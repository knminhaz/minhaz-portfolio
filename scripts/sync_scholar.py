from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
from pathlib import Path
from typing import Any
from urllib.parse import urljoin

ROOT_DIR = Path(__file__).resolve().parents[1]
LOCAL_PYTHON_PACKAGES = ROOT_DIR / ".python_packages"

if LOCAL_PYTHON_PACKAGES.exists():
    sys.path.insert(0, str(LOCAL_PYTHON_PACKAGES))

try:
    import requests
except Exception:
    requests = None

try:
    from bs4 import BeautifulSoup
except Exception:
    BeautifulSoup = None

try:
    from selenium import webdriver
    from selenium.webdriver.common.by import By
except Exception:
    webdriver = None
    By = None

try:
    from scholarly import scholarly
except Exception:
    scholarly = None

BASE_URL = "https://scholar.google.com"
DEFAULT_AUTHOR_ID = "yMHoydQAAAAJ"
DEFAULT_PROFILE_URL = f"{BASE_URL}/citations?hl=en&user={DEFAULT_AUTHOR_ID}"


class ScholarSyncError(RuntimeError):
    pass


class CaptchaBlockedError(ScholarSyncError):
    pass


def iso_now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Sync a single Google Scholar profile into local JSON.")
    parser.add_argument("--author-id", default=os.environ.get("SCHOLAR_AUTHOR_ID", DEFAULT_AUTHOR_ID))
    parser.add_argument("--profile-url", default=os.environ.get("SCHOLAR_PROFILE_URL", DEFAULT_PROFILE_URL))
    parser.add_argument("--out", default=str(ROOT_DIR / "site.data" / "scholar.json"))
    parser.add_argument("--cache", default=str(ROOT_DIR / "site.data" / "scholar.cache.json"))
    parser.add_argument(
        "--mode",
        choices=("auto", "import", "live", "cache"),
        default=os.environ.get("SCHOLAR_SYNC_MODE", "auto"),
        help="auto: import if provided then live then cache; import: require import artifact; live: requests/browser then cache; cache: project cache to output",
    )
    parser.add_argument("--import-path", default=os.environ.get("SCHOLAR_IMPORT_PATH", ""))
    parser.add_argument("--snapshot-source", default=os.environ.get("SCHOLAR_SNAPSHOT_PATH", ""))
    parser.add_argument("--browser", action="store_true", help="Launch a visible browser and wait for the Scholar profile to load.")
    parser.add_argument("--browser-timeout", type=int, default=180, help="Seconds to wait for an interactive browser fetch.")
    parser.add_argument(
        "--skip-scholarly",
        action="store_true",
        help="Skip the scholarly library and fall back to raw HTML fetch methods only.",
    )
    parser.add_argument(
        "--no-cache-fallback",
        action="store_true",
        help="Fail instead of writing a cache-based output when import/live sync fails.",
    )
    parser.add_argument(
        "--fail-on-fallback",
        action="store_true",
        help="Exit non-zero if the result had to fall back to cache.",
    )
    return parser.parse_args()


def read_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def coerce_int(value: Any) -> int:
    try:
        return int(value or 0)
    except (TypeError, ValueError):
        return 0


def build_public_profile_url(author_id: str) -> str:
    return f"{BASE_URL}/citations?hl=en&user={author_id}&cstart=0&pagesize=100"


def is_captcha_page(html: str) -> bool:
    lowered = html.lower()
    return (
        "gsc_captcha_ccl" in lowered
        or "please show you&#39;re not a robot" in lowered
        or "please show you're not a robot" in lowered
        or "grecaptcha.render" in lowered
    )


def text_or_empty(node: Any) -> str:
    return node.get_text(" ", strip=True) if node else ""


def parse_stats_table(soup: Any) -> dict[str, int]:
    metrics = {
        "total_citations": 0,
        "h_index": 0,
        "i10_index": 0,
    }

    for row in soup.select("#gsc_rsb_st tr"):
        cells = row.find_all("td")
        if len(cells) < 2:
            continue

        label = text_or_empty(cells[0]).lower()
        values = cells[1:]
        try:
            primary = int(text_or_empty(values[0]) or "0")
        except ValueError:
            primary = 0

        if "citations" in label:
            metrics["total_citations"] = primary
        elif "h-index" in label:
            metrics["h_index"] = primary
        elif "i10-index" in label:
            metrics["i10_index"] = primary

    return metrics


def parse_papers(soup: Any) -> list[dict[str, Any]]:
    papers: list[dict[str, Any]] = []

    for row in soup.select("#gsc_a_b tr.gsc_a_tr"):
        title_link = row.select_one(".gsc_a_at")
        title = text_or_empty(title_link)
        if not title:
            continue

        href = title_link.get("href", "") if title_link else ""
        citations_text = text_or_empty(row.select_one(".gsc_a_ac"))
        year_text = text_or_empty(row.select_one(".gsc_a_y span"))

        try:
            citations = int(citations_text)
        except ValueError:
            citations = 0

        try:
            year = int(year_text)
        except ValueError:
            year = None

        papers.append(
            {
                "title": title,
                "citations": citations,
                "year": year,
                "scholarUrl": urljoin(BASE_URL, href),
            }
        )

    return papers


def parse_yearly_citations(soup: Any) -> list[dict[str, int]]:
    years = [text_or_empty(node) for node in soup.select("#gsc_g_x .gsc_g_t")]
    counts = [text_or_empty(node) for node in soup.select("#gsc_g_bars .gsc_g_al")]

    series: list[dict[str, int]] = []
    for year_text, count_text in zip(years, counts):
        try:
            year = int(year_text)
            count = int(count_text)
        except ValueError:
            continue
        series.append({"year": year, "citations": count})

    return series


def fetch_via_scholarly(author_id: str) -> dict[str, Any]:
    if scholarly is None:
        raise ScholarSyncError("scholarly is not installed")

    author = scholarly.search_author_id(author_id, filled=False, sortby="citedby", publication_limit=200)
    if not author:
        raise ScholarSyncError(f"scholarly could not resolve author id {author_id}")

    filled = scholarly.fill(author, sections=["basics", "indices", "publications"], sortby="citedby", publication_limit=200)
    if not filled:
        raise ScholarSyncError("scholarly returned an empty author payload")

    return filled


def normalize_from_scholarly_payload(
    author: dict[str, Any],
    *,
    author_id: str,
    profile_url: str,
    previous_payload: dict[str, Any] | None,
) -> dict[str, Any]:
    timestamp = iso_now()
    citations_per_year = author.get("cites_per_year", {}) or {}
    yearly_citations = []

    for year, citations in sorted(citations_per_year.items(), key=lambda item: int(item[0])):
        try:
            yearly_citations.append({"year": int(year), "citations": coerce_int(citations)})
        except (TypeError, ValueError):
            continue

    papers = []
    for publication in author.get("publications", []) or []:
        bib = publication.get("bib", {}) or {}
        title = str(bib.get("title", "")).strip()
        if not title:
            continue

        year = bib.get("pub_year") or bib.get("year")
        url = publication.get("pub_url") or publication.get("author_pub_url") or publication.get("citedby_url", "")
        if url and url.startswith("/"):
            url = urljoin(BASE_URL, url)

        papers.append(
            {
                "title": title,
                "citations": coerce_int(publication.get("num_citations", publication.get("citedby", 0))),
                "year": coerce_int(year) or None,
                "scholarUrl": url,
            }
        )

    scholar_profile = {
        "name": author.get("name", ""),
        "affiliation": author.get("affiliation", ""),
        "email": author.get("email_domain", ""),
        "interests": [str(item).strip() for item in author.get("interests", []) or [] if str(item).strip()],
    }

    return {
        "authorId": author.get("scholar_id", author_id) or author_id,
        "profileUrl": profile_url,
        "source": "google_scholar_scholarly",
        "fetchMethod": "scholarly",
        "syncStatus": "fresh",
        "lastAttemptedAt": timestamp,
        "lastSyncedAt": timestamp,
        "warning": "",
        "warnings": [],
        "scholarProfile": scholar_profile,
        "totalCitations": coerce_int(author.get("citedby", 0)),
        "hIndex": coerce_int(author.get("hindex", 0)),
        "i10Index": coerce_int(author.get("i10index", 0)),
        "yearlyCitations": yearly_citations,
        "papers": papers,
        "previousSource": previous_payload.get("source", "") if previous_payload else "",
    }


def normalize_from_profile_html(
    html: str,
    *,
    author_id: str,
    profile_url: str,
    source: str,
    fetch_method: str,
    previous_payload: dict[str, Any] | None,
) -> dict[str, Any]:
    if BeautifulSoup is None:
        raise ScholarSyncError("beautifulsoup4 is required to parse Scholar HTML")

    if is_captcha_page(html):
        raise CaptchaBlockedError("Google Scholar returned a CAPTCHA challenge")

    soup = BeautifulSoup(html, "html.parser")
    name = text_or_empty(soup.select_one("#gsc_prf_in"))
    if not name:
        raise ScholarSyncError("Scholar profile HTML did not contain a profile header")

    affiliation_nodes = soup.select(".gsc_prf_il")
    affiliation = text_or_empty(affiliation_nodes[0]) if affiliation_nodes else ""
    email = text_or_empty(affiliation_nodes[1]) if len(affiliation_nodes) > 1 else ""
    interests = [text_or_empty(node) for node in soup.select("#gsc_prf_int a") if text_or_empty(node)]
    metrics = parse_stats_table(soup)
    papers = parse_papers(soup)
    yearly_citations = parse_yearly_citations(soup)
    timestamp = iso_now()

    return {
        "authorId": author_id,
        "profileUrl": profile_url,
        "source": source,
        "fetchMethod": fetch_method,
        "syncStatus": "fresh",
        "lastAttemptedAt": timestamp,
        "lastSyncedAt": timestamp,
        "warning": "",
        "warnings": [],
        "scholarProfile": {
            "name": name,
            "affiliation": affiliation,
            "email": email,
            "interests": interests,
        },
        "totalCitations": metrics["total_citations"],
        "hIndex": metrics["h_index"],
        "i10Index": metrics["i10_index"],
        "yearlyCitations": yearly_citations,
        "papers": papers,
        "previousSource": previous_payload.get("source", "") if previous_payload else "",
    }


def normalize_legacy_snapshot(payload: dict[str, Any], *, source: str, previous_payload: dict[str, Any] | None) -> dict[str, Any]:
    timestamp = iso_now()
    profile_url = payload.get("profileUrl") or DEFAULT_PROFILE_URL
    author_id_match = re.search(r"user=([A-Za-z0-9_-]+)", profile_url)
    author_id = author_id_match.group(1) if author_id_match else DEFAULT_AUTHOR_ID
    papers = []

    for paper in payload.get("papers", []):
        papers.append(
            {
                "title": paper.get("title", ""),
                "citations": int(paper.get("citations", 0) or 0),
                "year": paper.get("year"),
                "scholarUrl": paper.get("scholarUrl", paper.get("link", "")),
            }
        )

    return {
        "authorId": author_id,
        "profileUrl": profile_url,
        "source": source,
        "fetchMethod": "import",
        "syncStatus": "fresh",
        "lastAttemptedAt": timestamp,
        "lastSyncedAt": payload.get("lastSyncedAt", timestamp),
        "warning": "",
        "warnings": [],
        "scholarProfile": payload.get("scholarProfile", {}),
        "totalCitations": coerce_int(payload.get("totalCitations", payload.get("total_citations", 0))),
        "hIndex": coerce_int(payload.get("hIndex", payload.get("h_index", 0))),
        "i10Index": coerce_int(payload.get("i10Index", payload.get("i10_index", 0))),
        "yearlyCitations": payload.get("yearlyCitations", []),
        "papers": papers,
        "previousSource": previous_payload.get("source", "") if previous_payload else "",
    }


def normalize_combined_snapshot(payload: dict[str, Any], *, source: str, previous_payload: dict[str, Any] | None) -> dict[str, Any]:
    timestamp = iso_now()
    papers = [
        {
            "title": paper.get("title", ""),
            "citations": int(paper.get("citations", 0) or 0),
            "year": None,
            "scholarUrl": paper.get("link", ""),
        }
        for paper in payload.get("papers", [])
    ]

    return {
        "authorId": DEFAULT_AUTHOR_ID,
        "profileUrl": DEFAULT_PROFILE_URL,
        "source": source,
        "fetchMethod": "legacy_snapshot",
        "syncStatus": "fresh",
        "lastAttemptedAt": timestamp,
        "lastSyncedAt": timestamp,
        "warning": "",
        "warnings": [],
        "scholarProfile": {},
        "totalCitations": coerce_int(payload.get("total_citations", 0)),
        "hIndex": coerce_int(payload.get("h_index", 0)),
        "i10Index": coerce_int(payload.get("i10_index", 0)),
        "yearlyCitations": [],
        "papers": papers,
        "previousSource": previous_payload.get("source", "") if previous_payload else "",
    }


def fetch_via_requests(profile_url: str) -> str:
    if requests is None:
        raise ScholarSyncError("requests is not installed")

    response = requests.get(
        profile_url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9",
        },
        timeout=30,
    )
    response.raise_for_status()
    return response.text


def fetch_via_browser(profile_url: str, timeout_seconds: int) -> str:
    if webdriver is None or By is None:
        raise ScholarSyncError("selenium is not installed")

    options = webdriver.ChromeOptions()
    options.add_argument("--start-maximized")
    driver = webdriver.Chrome(options=options)

    try:
        driver.get(profile_url)
        deadline = time.time() + timeout_seconds

        while time.time() < deadline:
            html = driver.page_source
            if not is_captcha_page(html) and driver.find_elements(By.CSS_SELECTOR, "#gsc_prf_in"):
                return html
            time.sleep(2)

        raise CaptchaBlockedError("Interactive browser mode timed out before Scholar became accessible")
    finally:
        driver.quit()


def normalize_current_snapshot(payload: dict[str, Any], *, source: str, previous_payload: dict[str, Any] | None) -> dict[str, Any]:
    timestamp = iso_now()
    normalized = normalize_legacy_snapshot(payload, source=source, previous_payload=previous_payload)
    normalized["fetchMethod"] = payload.get("fetchMethod", "import")
    normalized["syncStatus"] = payload.get("syncStatus", "fresh")
    normalized["lastAttemptedAt"] = payload.get("lastAttemptedAt", timestamp)
    normalized["warning"] = payload.get("warning", "")
    normalized["warnings"] = payload.get("warnings", [])
    normalized["authorId"] = payload.get("authorId", normalized["authorId"])
    normalized["previousSource"] = payload.get("previousSource", normalized["previousSource"])
    return normalized


def load_import_payload(import_path: Path, *, author_id: str, profile_url: str, previous_payload: dict[str, Any] | None) -> dict[str, Any]:
    if import_path.suffix.lower() == ".json":
        payload = read_json(import_path)
        if "totalCitations" in payload or "hIndex" in payload or "syncStatus" in payload:
            return normalize_current_snapshot(payload, source=f"import:{import_path.name}", previous_payload=previous_payload)
        if "total_citations" in payload and "papers" in payload:
            return normalize_combined_snapshot(payload, source=f"import:{import_path.name}", previous_payload=previous_payload)
        return normalize_legacy_snapshot(payload, source=f"import:{import_path.name}", previous_payload=previous_payload)

    html = import_path.read_text(encoding="utf-8")
    return normalize_from_profile_html(
        html,
        author_id=author_id,
        profile_url=profile_url,
        source=f"import:{import_path.name}",
        fetch_method="html_import",
        previous_payload=previous_payload,
    )


def load_combined_snapshot(snapshot_source: Path, previous_payload: dict[str, Any] | None) -> dict[str, Any]:
    combined = snapshot_source.read_text(encoding="utf-8")
    block_match = re.search(
        r"--- Start of: .*scholar_full_data\.json ---([\s\S]*?)--- End of: scholar_full_data\.json ---",
        combined,
    )

    if not block_match:
        raise ScholarSyncError("Could not locate scholar_full_data.json inside combined_scripts.txt")

    json_text = (
        block_match.group(1)
        .replace("```json", "", 1)
        .replace("```", "")
        .strip()
    )
    payload = json.loads(json_text)
    return normalize_combined_snapshot(payload, source="combined_scripts_embedded_snapshot", previous_payload=previous_payload)


def fallback_to_cache(
    cache_payload: dict[str, Any],
    *,
    warning: str,
    attempted_source: str,
    author_id: str,
    profile_url: str,
) -> dict[str, Any]:
    attempted_at = iso_now()
    warnings = list(cache_payload.get("warnings", []))
    warnings.append(warning)
    prior_source = cache_payload.get("source", "")

    cache_payload = dict(cache_payload)
    cache_payload["authorId"] = cache_payload.get("authorId", author_id)
    cache_payload["profileUrl"] = cache_payload.get("profileUrl", profile_url)
    cache_payload["scholarProfile"] = cache_payload.get("scholarProfile", {})
    cache_payload["yearlyCitations"] = cache_payload.get("yearlyCitations", [])
    cache_payload["source"] = "cache_fallback"
    cache_payload["cacheSource"] = prior_source
    cache_payload["fetchMethod"] = attempted_source
    cache_payload["syncStatus"] = "fallback"
    cache_payload["lastAttemptedAt"] = attempted_at
    cache_payload["warning"] = warning
    cache_payload["warnings"] = warnings[-5:]
    return cache_payload


def project_cache_payload(
    cache_payload: dict[str, Any],
    *,
    author_id: str,
    profile_url: str,
    source: str,
    sync_status: str,
    fetch_method: str,
    warning: str = "",
) -> dict[str, Any]:
    projected = dict(cache_payload)
    projected["authorId"] = projected.get("authorId", author_id)
    projected["profileUrl"] = projected.get("profileUrl", profile_url)
    projected["source"] = source
    projected["cacheSource"] = cache_payload.get("source", "")
    projected["fetchMethod"] = fetch_method
    projected["syncStatus"] = sync_status
    projected["lastAttemptedAt"] = iso_now()
    projected["warning"] = warning
    warnings = list(projected.get("warnings", []))
    if warning:
        warnings.append(warning)
    projected["warnings"] = warnings[-5:]
    return projected


def write_success(path: Path, cache_path: Path, payload: dict[str, Any], message: str) -> int:
    write_json(path, payload)
    write_json(cache_path, payload)
    print(message)
    return 0


def format_errors(errors: list[str]) -> str:
    return "; ".join(error for error in errors if error) or "unknown Scholar sync error"


def main() -> int:
    args = parse_args()
    out_path = Path(args.out).resolve()
    cache_path = Path(args.cache).resolve()
    import_path = Path(args.import_path).resolve() if args.import_path else None
    snapshot_source = Path(args.snapshot_source).resolve() if args.snapshot_source else None
    author_id = args.author_id
    profile_url = args.profile_url or build_public_profile_url(author_id)
    allow_cache_fallback = not args.no_cache_fallback

    previous_payload = read_json(cache_path) if cache_path.exists() else None
    errors: list[str] = []

    if args.mode == "cache":
        if not previous_payload:
            raise ScholarSyncError("Cache mode requested but no cache file was available")
        payload = project_cache_payload(
            previous_payload,
            author_id=author_id,
            profile_url=profile_url,
            source="cache_projection",
            sync_status="cache",
            fetch_method="cache",
        )
        write_json(out_path, payload)
        print(f"Wrote {out_path.relative_to(ROOT_DIR)} from cache projection")
        return 0

    if args.mode in ("auto", "import"):
        if args.mode == "import" and not (import_path and import_path.exists()):
            raise ScholarSyncError("Import mode requires an existing --import-path artifact")

        if import_path and import_path.exists():
            payload = load_import_payload(import_path, author_id=author_id, profile_url=profile_url, previous_payload=previous_payload)
            return write_success(out_path, cache_path, payload, f"Wrote {out_path.relative_to(ROOT_DIR)} from {payload['source']}")
        elif args.mode == "import":
            errors.append("Import mode was requested without an import artifact")

    if args.mode in ("auto", "live") and not args.skip_scholarly:
        try:
            author = fetch_via_scholarly(author_id)
            payload = normalize_from_scholarly_payload(
                author,
                author_id=author_id,
                profile_url=profile_url,
                previous_payload=previous_payload,
            )
            return write_success(out_path, cache_path, payload, f"Wrote {out_path.relative_to(ROOT_DIR)} from scholarly author data")
        except Exception as scholarly_error:
            errors.append(f"scholarly: {scholarly_error}")

    try:
        if args.mode in ("auto", "live"):
            html = fetch_via_requests(profile_url)
            payload = normalize_from_profile_html(
                html,
                author_id=author_id,
                profile_url=profile_url,
                source="google_scholar_public_profile",
                fetch_method="requests",
                previous_payload=previous_payload,
            )
            return write_success(out_path, cache_path, payload, f"Wrote {out_path.relative_to(ROOT_DIR)} from direct Scholar profile HTML")
    except Exception as request_error:
        errors.append(f"requests: {request_error}")

    if args.mode in ("auto", "live") and args.browser:
        try:
            html = fetch_via_browser(profile_url, args.browser_timeout)
            payload = normalize_from_profile_html(
                html,
                author_id=author_id,
                profile_url=profile_url,
                source="google_scholar_browser_session",
                fetch_method="selenium",
                previous_payload=previous_payload,
            )
            return write_success(out_path, cache_path, payload, f"Wrote {out_path.relative_to(ROOT_DIR)} from interactive browser mode")
        except Exception as browser_error:
            errors.append(f"browser: {browser_error}")

    if allow_cache_fallback and previous_payload:
        attempted_source = {
            "import": "import",
            "live": "requests" + ("+selenium" if args.browser else ""),
        }.get(args.mode, "import+requests" + ("+selenium" if args.browser else ""))
        payload = fallback_to_cache(
            previous_payload,
            warning=format_errors(errors),
            attempted_source=attempted_source,
            author_id=author_id,
            profile_url=profile_url,
        )
        write_json(out_path, payload)
        print(f"Wrote {out_path.relative_to(ROOT_DIR)} using cached Scholar data")
        return 1 if args.fail_on_fallback else 0

    if snapshot_source and snapshot_source.exists():
        payload = load_combined_snapshot(snapshot_source, previous_payload=previous_payload)
        return write_success(out_path, cache_path, payload, f"Wrote {out_path.relative_to(ROOT_DIR)} from combined snapshot fallback")

    raise ScholarSyncError(f"Scholar sync failed and no usable fallback was available: {format_errors(errors)}")


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        raise
