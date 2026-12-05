"""End-to-end tests for the analog-digital-circuit rendering and lint pipeline."""

import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = ROOT / "scripts"
EXAMPLES_DIR = ROOT / "examples"
SYMBOLS_SVG = ROOT / "assets" / "symbols.svg"

STRICT_EXAMPLES = [
    "analog_ce_amp.html",
    "analog_r2r_dac.html",
    "analog_transformer_osc.html",
    "digital_161_counter.html",
]


class TestCircuitPipeline(unittest.TestCase):
    def test_symbols_svg_contains_all_gallery_symbols(self):
        tree = ET.parse(SYMBOLS_SVG)
        root = tree.getroot()
        defs = next((el for el in root.iter() if el.tag.endswith("defs")), root)
        symbol_ids = {
            el.attrib["id"]
            for el in defs
            if (el.tag.endswith("g") or el.tag.endswith("symbol")) and "id" in el.attrib
        }

        self.assertGreaterEqual(len(symbol_ids), 74)

        sys.path.insert(0, str(SCRIPTS_DIR))
        try:
            import make_gallery
        finally:
            sys.path.pop(0)

        gallery_ids = [entry[0] for entry in make_gallery.S]
        missing = [sid for sid in gallery_ids if sid not in symbol_ids]
        self.assertEqual(missing, [], f"Missing symbol definitions: {missing}")

    def test_strict_examples_render_and_lint_clean(self):
        render_script = SCRIPTS_DIR / "render_png.py"
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            for html_name in STRICT_EXAMPLES:
                with self.subTest(example=html_name):
                    src = EXAMPLES_DIR / html_name
                    out_png = tmp / f"{src.stem}.png"
                    out_svg = tmp / f"{src.stem}.svg"

                    proc = subprocess.run(
                        [
                            sys.executable,
                            str(render_script),
                            str(src),
                            str(out_png),
                            "--svg",
                            "--strict",
                        ],
                        capture_output=True,
                        text=True,
                        encoding="utf-8",
                        errors="replace",
                        timeout=120,
                    )
                    self.assertEqual(
                        proc.returncode,
                        0,
                        f"Strict render/lint failed for {html_name}:\n{proc.stdout}\n{proc.stderr}",
                    )
                    self.assertTrue(out_png.is_file() and out_png.stat().st_size > 0)
                    self.assertTrue(out_svg.is_file() and out_svg.stat().st_size > 0)

    def test_symbol_gallery_renders(self):
        render_script = SCRIPTS_DIR / "render_png.py"
        src = EXAMPLES_DIR / "symbol_gallery.html"
        with tempfile.TemporaryDirectory() as tmpdir:
            out_png = Path(tmpdir) / "symbol_gallery.png"
            proc = subprocess.run(
                [sys.executable, str(render_script), str(src), str(out_png)],
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=120,
            )
            self.assertEqual(
                proc.returncode,
                0,
                f"Gallery render failed:\n{proc.stdout}\n{proc.stderr}",
            )
            self.assertTrue(out_png.is_file() and out_png.stat().st_size > 0)


if __name__ == "__main__":
    unittest.main()
