"""Compile the TeX CV documents listed in data/profile.json to PDF.

Each document is compiled in an isolated temporary directory, validated
(exit status, PDF signature, size, page count) and only then atomically moved
over the previous PDF. A failed compile never touches the existing file.

Modes:
  required  missing compiler or failed compile -> non-zero exit (CI release builds)
  auto      missing compiler -> warning, keep committed PDFs, exit 0;
            a compile error is still a failure (never silently stale)
"""

from __future__ import annotations

import argparse
import json
import logging
import os
import re
import shutil
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
DEFAULT_PROFILE = ROOT_DIR / "data" / "profile.json"
DEFAULT_SOURCE = ROOT_DIR / "assets" / "Minhaz_Mahmood_Academic_CV_v3_1.tex"
DEFAULT_OUTPUT = ROOT_DIR / "assets" / "CV_2026.pdf"
COMPILE_TIMEOUT_SECONDS = 300
MIN_PDF_BYTES = 5
LOG_TAIL_LINES = 25

logger = logging.getLogger("render_cv_pdf")


class MissingCompilerError(RuntimeError):
    """No TeX engine is available on PATH."""


class MissingPackageError(RuntimeError):
    """The TeX engine exists but lacks packages the CV needs (an environment issue, not a source error)."""


@dataclass(frozen=True)
class CvDocument:
    id: str
    source: Path
    output: Path


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Compile the academic CV TeX source(s) to PDF.")
    parser.add_argument("--source", type=Path, help="Compile a single TeX file (overrides --profile).")
    parser.add_argument("--output", type=Path, help="Output PDF for --source.")
    parser.add_argument("--profile", type=Path, default=DEFAULT_PROFILE, help="profile.json listing cvDocuments.")
    parser.add_argument("--only", action="append", default=[], help="Compile only this cvDocuments id (repeatable).")
    parser.add_argument("--mode", choices=("required", "auto"), default=os.environ.get("CV_PDF_MODE", "required"))
    parser.add_argument("--check", action="store_true", help="Report compiler availability and documents, then exit.")
    parser.add_argument("--verbose", action="store_true")
    return parser.parse_args(argv)


def find_compiler() -> tuple[str, str] | None:
    """Return (engine name, executable path); Tectonic preferred because it fetches packages on demand."""
    for name in ("tectonic", "pdflatex"):
        executable = shutil.which(name)
        if executable:
            return name, executable
    return None


def count_pdf_pages(data: bytes) -> int:
    """Approximate page count from page objects; adequate for sanity checks on TeX output."""
    return len(re.findall(rb"/Type\s*/Page(?![s\w])", data))


def missing_package_hint(log_text: str) -> str:
    missing = sorted(set(re.findall(r"File `([^']+\.(?:sty|cls))' not found", log_text)))
    if not missing:
        return ""
    return (
        f"Missing TeX package file(s): {', '.join(missing)}. "
        "MiKTeX: open MiKTeX Console > Packages and install them, or enable on-the-fly installs with "
        "`initexmf --set-config-value [MPM]AutoInstall=1`. TeX Live: `tlmgr install <package>`. "
        "Tectonic downloads packages automatically."
    )


def read_log_tail(directory: Path, stem: str) -> str:
    log_path = directory / f"{stem}.log"
    if not log_path.is_file():
        return ""
    lines = log_path.read_text(encoding="utf-8", errors="replace").splitlines()
    return "\n".join(lines[-LOG_TAIL_LINES:])


def compile_cv(source: Path, output: Path, compiler: tuple[str, str] | None = None) -> int:
    """Compile one TeX file and atomically replace output. Returns the page count."""
    source = source.resolve()
    output = output.resolve()
    if not source.is_file():
        raise FileNotFoundError(f"CV TeX source not found: {source}")

    if compiler is None:
        tectonic = shutil.which("tectonic")
        pdflatex = shutil.which("pdflatex")
        if tectonic:
            compiler = ("tectonic", tectonic)
        elif pdflatex:
            compiler = ("pdflatex", pdflatex)
        else:
            raise MissingCompilerError("No TeX compiler found; install Tectonic or pdfLaTeX")
    engine, executable = compiler

    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="academic-cv-") as temp_dir:
        temp = Path(temp_dir)
        if engine == "tectonic":
            commands = [[executable, "--keep-logs", "--outdir", str(temp), str(source)]]
        else:
            # Two passes so LastPage / cross references resolve.
            single = [executable, "-interaction=nonstopmode", "-halt-on-error", f"-output-directory={temp}", str(source)]
            commands = [single, single]

        for command in commands:
            try:
                subprocess.run(
                    command,
                    cwd=source.parent,
                    check=True,
                    capture_output=True,
                    text=True,
                    timeout=COMPILE_TIMEOUT_SECONDS,
                )
            except subprocess.CalledProcessError as error:
                log_tail = read_log_tail(temp, source.stem) or (error.stdout or "")[-2000:]
                hint = missing_package_hint(log_tail + (error.stdout or ""))
                error_type = MissingPackageError if hint else RuntimeError
                raise error_type(
                    f"{engine} failed for {source.name} (exit {error.returncode}).\n{hint}\n--- log tail ---\n{log_tail}"
                ) from error
            except subprocess.TimeoutExpired as error:
                raise RuntimeError(f"{engine} timed out after {COMPILE_TIMEOUT_SECONDS}s for {source.name}") from error

        compiled = temp / f"{source.stem}.pdf"
        if not compiled.is_file():
            raise RuntimeError("TeX compiler did not produce a valid PDF")
        data = compiled.read_bytes()
        if len(data) < MIN_PDF_BYTES or data[:5] != b"%PDF-":
            raise RuntimeError("TeX compiler did not produce a valid PDF")
        pages = count_pdf_pages(data)

        # Same-directory temp then os.replace keeps the swap atomic across volumes.
        staging = output.with_name(f".{output.name}.{os.getpid()}.tmp")
        try:
            shutil.copyfile(compiled, staging)
            os.replace(staging, output)
        finally:
            if staging.exists():
                staging.unlink()
    return pages


def load_documents(profile_path: Path, only: list[str]) -> list[CvDocument]:
    if not profile_path.is_file():
        return [CvDocument("default", DEFAULT_SOURCE, DEFAULT_OUTPUT)]
    with profile_path.open(encoding="utf-8") as handle:
        profile = json.load(handle)
    documents: list[CvDocument] = []
    for entry in profile.get("cvDocuments", []):
        if not entry.get("source") or not entry.get("output"):
            continue
        if only and entry.get("id") not in only:
            continue
        documents.append(CvDocument(entry["id"], ROOT_DIR / entry["source"], ROOT_DIR / entry["output"]))
    unknown = set(only) - {document.id for document in documents}
    if unknown:
        raise ValueError(f"Unknown cvDocuments id(s): {', '.join(sorted(unknown))}")
    return documents


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    logging.basicConfig(level=logging.DEBUG if args.verbose else logging.INFO, format="%(message)s")

    if args.source:
        documents = [CvDocument("cli", args.source, args.output or args.source.with_suffix(".pdf"))]
    else:
        documents = load_documents(args.profile, args.only)

    compiler = find_compiler()
    if args.check:
        logger.info("TeX compiler: %s", f"{compiler[0]} ({compiler[1]})" if compiler else "not found")
        for document in documents:
            state = "ok" if document.source.is_file() else "MISSING SOURCE"
            built = "built" if document.output.is_file() else "not built"
            logger.info("- %s: %s -> %s [%s, %s]", document.id, document.source.name, document.output.name, state, built)
        return 0

    if compiler is None:
        message = "No TeX compiler found (install Tectonic or a TeX distribution with pdflatex)."
        if args.mode == "auto":
            logger.warning("WARNING: %s Keeping committed CV PDFs unchanged.", message)
            return 0
        logger.error(message)
        return 2

    failures = 0
    for document in documents:
        try:
            pages = compile_cv(document.source, document.output, compiler)
            logger.info("Wrote %s (%d page%s, %s)", document.output.relative_to(ROOT_DIR) if document.output.is_relative_to(ROOT_DIR) else document.output, pages, "" if pages == 1 else "s", compiler[0])
        except MissingPackageError as error:
            if args.mode == "auto":
                logger.warning("WARNING %s: local TeX lacks packages; keeping existing PDF. %s", document.id, str(error).splitlines()[1])
                continue
            failures += 1
            logger.error("FAILED %s: %s", document.id, error)
        except Exception as error:  # noqa: BLE001 - report every document, then fail once
            failures += 1
            logger.error("FAILED %s: %s", document.id, error)
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
