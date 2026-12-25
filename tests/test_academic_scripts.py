import tempfile
import unittest
import sys
from pathlib import Path
from unittest.mock import patch

from bs4 import BeautifulSoup

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import render_cv_pdf
import sync_scholar


class ScholarParserTests(unittest.TestCase):
    def test_metrics_and_explicit_zero_are_parsed_without_fabricating_missing_values(self):
        html = """<div id='gsc_prf_in'>Researcher</div><div id='gsc_prf_il'>University</div>
        <table id='gsc_rsb_st'><tr><td>Citations</td><td>0</td><td>0</td></tr>
        <tr><td>h-index</td><td>0</td><td>0</td></tr><tr><td>i10-index</td><td>0</td><td>0</td></tr></table>
        <table id='gsc_a_b'><tbody><tr class='gsc_a_tr'><td><a class='gsc_a_at' href='/paper'>Paper</a></td>
        <td class='gsc_a_ac'></td><td class='gsc_a_y'><span>2024</span></td></tr></tbody></table>"""
        soup = BeautifulSoup(html, "html.parser")
        self.assertEqual(sync_scholar.parse_stats_table(soup)["total_citations"], 0)
        self.assertIsNone(sync_scholar.parse_papers(soup)[0]["citations"])

    def test_missing_metrics_and_captcha_are_rejected(self):
        with self.assertRaises(sync_scholar.ScholarSyncError):
            sync_scholar.parse_stats_table(BeautifulSoup("<table id='gsc_rsb_st'></table>", "html.parser"))
        with self.assertRaises(sync_scholar.CaptchaBlockedError):
            sync_scholar.normalize_from_profile_html(
                "<div id='gsc_captcha_ccl'>robot</div>", author_id="abc",
                profile_url="https://scholar.google.com/citations?user=abc", source="fixture",
                fetch_method="fixture", previous_payload=None,
            )

    def test_wrong_scholar_identity_is_rejected(self):
        with self.assertRaisesRegex(sync_scholar.ScholarSyncError, "identity mismatch"):
            sync_scholar.normalize_from_scholarly_payload(
                {"scholar_id": "other", "citedby": 1, "hindex": 1, "i10index": 1, "publications": []},
                author_id="expected", profile_url="https://scholar.google.com/citations?user=expected",
                previous_payload=None,
            )

    def test_atomic_json_write_replaces_file_and_leaves_no_temp_file(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "snapshot.json"
            target.write_text('{"old": true}', encoding="utf-8")
            sync_scholar.write_json(target, {"fresh": True})
            self.assertEqual(sync_scholar.read_json(target), {"fresh": True})
            self.assertEqual(list(Path(directory).glob("*.tmp")), [])


class YearlyCitationTests(unittest.TestCase):
    def test_histogram_bars_map_by_z_index_and_missing_years_are_zero(self):
        html = """
        <div class="gsc_md_hist_b">
          <span class="gsc_g_t">2022</span><span class="gsc_g_t">2023</span>
          <span class="gsc_g_t">2024</span><span class="gsc_g_t">2025</span>
          <a class="gsc_g_a" style="right:200px;height:20px;z-index:4"><span class="gsc_g_al">2</span></a>
          <a class="gsc_g_a" style="right:120px;height:40px;z-index:2"><span class="gsc_g_al">30</span></a>
          <a class="gsc_g_a" style="right:80px;height:60px;z-index:1"><span class="gsc_g_al">41</span></a>
        </div>"""
        series = sync_scholar.parse_yearly_citations(BeautifulSoup(html, "html.parser"))
        self.assertEqual(series, [
            {"year": 2022, "citations": 2},
            {"year": 2023, "citations": 0},
            {"year": 2024, "citations": 30},
            {"year": 2025, "citations": 41},
        ])

    def test_legacy_markup_without_z_index_and_empty_histogram(self):
        legacy = """<div id="gsc_g_x"><span class="gsc_g_t">2024</span><span class="gsc_g_t">2025</span></div>
        <div id="gsc_g_bars"><a class="gsc_g_a"><span class="gsc_g_al">5</span></a><a class="gsc_g_a"><span class="gsc_g_al">9</span></a></div>"""
        self.assertEqual(
            sync_scholar.parse_yearly_citations(BeautifulSoup(legacy, "html.parser")),
            [{"year": 2024, "citations": 5}, {"year": 2025, "citations": 9}],
        )
        self.assertEqual(sync_scholar.parse_yearly_citations(BeautifulSoup("<div></div>", "html.parser")), [])


class PdfRendererTests(unittest.TestCase):
    def test_failed_tex_compile_preserves_existing_pdf(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "cv source.tex"
            output = Path(directory) / "existing.pdf"
            source.write_text("\\documentclass{article}", encoding="utf-8")
            output.write_bytes(b"old-pdf-content")
            with patch.object(render_cv_pdf.shutil, "which", side_effect=lambda name: "tectonic.exe" if name == "tectonic" else None), \
                 patch.object(render_cv_pdf.subprocess, "run", side_effect=RuntimeError("compile failed")):
                with self.assertRaises(RuntimeError):
                    render_cv_pdf.compile_cv(source, output)
            self.assertEqual(output.read_bytes(), b"old-pdf-content")

    def test_successful_tex_compile_promotes_pdf_atomically(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "cv source.tex"
            output = Path(directory) / "generated.pdf"
            source.write_text("\\documentclass{article}", encoding="utf-8")

            def fake_compile(command, **_kwargs):
                temp_dir = Path(command[command.index("--outdir") + 1])
                (temp_dir / f"{source.stem}.pdf").write_bytes(b"%PDF-fresh")

            with patch.object(render_cv_pdf.shutil, "which", side_effect=lambda name: "tectonic.exe" if name == "tectonic" else None), \
                 patch.object(render_cv_pdf.subprocess, "run", side_effect=fake_compile):
                render_cv_pdf.compile_cv(source, output)
            self.assertEqual(output.read_bytes(), b"%PDF-fresh")



class PdfModeTests(unittest.TestCase):
    def test_page_count_and_missing_package_hint(self):
        self.assertEqual(render_cv_pdf.count_pdf_pages(b"%PDF /Type /Pages /Type /Page x /Type/Page"), 2)
        hint = render_cv_pdf.missing_package_hint("! LaTeX Error: File `tgpagella.sty' not found.")
        self.assertIn("tgpagella.sty", hint)
        self.assertEqual(render_cv_pdf.missing_package_hint("all good"), "")

    def test_auto_mode_without_compiler_keeps_pdfs_and_succeeds(self):
        with patch.object(render_cv_pdf, "find_compiler", return_value=None):
            self.assertEqual(render_cv_pdf.main(["--mode", "auto"]), 0)
            self.assertEqual(render_cv_pdf.main(["--mode", "required"]), 2)

    def test_auto_mode_tolerates_missing_packages_but_required_fails(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "cv.tex"
            source.write_text("x", encoding="utf-8")
            args = ["--source", str(source), "--output", str(Path(directory) / "cv.pdf")]
            error = render_cv_pdf.MissingPackageError("pdflatex failed\nMissing TeX package file(s): x.sty")
            with patch.object(render_cv_pdf, "find_compiler", return_value=("pdflatex", "pdflatex")), \
                 patch.object(render_cv_pdf, "compile_cv", side_effect=error):
                self.assertEqual(render_cv_pdf.main(args + ["--mode", "auto"]), 0)
                self.assertEqual(render_cv_pdf.main(args + ["--mode", "required"]), 1)

    def test_profile_documents_are_loaded_and_unknown_ids_rejected(self):
        documents = render_cv_pdf.load_documents(render_cv_pdf.DEFAULT_PROFILE, [])
        self.assertTrue(any(document.id == "academic" for document in documents))
        with self.assertRaises(ValueError):
            render_cv_pdf.load_documents(render_cv_pdf.DEFAULT_PROFILE, ["does-not-exist"])


class ScholarDryRunTests(unittest.TestCase):
    def test_dry_run_persist_writes_nothing(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "scholar.json"
            with patch.object(sync_scholar, "DRY_RUN", True):
                sync_scholar.persist(target, {"syncStatus": "fresh", "papers": []})
            self.assertFalse(target.exists())
            sync_scholar.persist(target, {"syncStatus": "fresh"})
            self.assertTrue(target.exists())


class OgImageTests(unittest.TestCase):
    def test_renders_png_of_expected_size(self):
        import make_og_image
        from PIL import Image

        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "og.png"
            make_og_image.render(output, Path(directory) / "missing.jpg")
            with Image.open(output) as image:
                self.assertEqual(image.size, (1200, 630))

if __name__ == "__main__":
    unittest.main()
