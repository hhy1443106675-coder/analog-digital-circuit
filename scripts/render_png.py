#!/usr/bin/env python3
"""Render an HTML/SVG schematic to a 2x-DPI, auto-sized, auto-cropped PNG,
then run an automatic geometry lint (text-over-wire, overlapping labels,
dangling wire ends, missing / spurious junction dots, slashed-zero fonts).

Usage:
    python render_png.py <input.html> <output.png> [width] [height]
                         [--svg] [--no-lint] [--strict] [--scale N]

    --svg       also write <output>.svg (standalone vector, styles inlined)
    --no-lint   skip the geometry lint
    --strict    exit with code 2 if the lint reports any WARN
    --scale N   device scale factor (default 2)

Env:
    CHROME_PATH   explicit path to msedge / chrome / chromium
    ADC_NO_SANDBOX=1   add --no-sandbox (Linux root / containers)
"""

import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

try:
    from PIL import Image, ImageChops
except ImportError:  # pragma: no cover
    sys.exit("Pillow is required:  pip install pillow")

SCRIPT_DIR = Path(__file__).resolve().parent
LINT_JS = (SCRIPT_DIR / "lint.js").read_text(encoding="utf-8")

# Expands every <svg> viewBox so nothing drawn at negative / overflow coords is lost.
AUTO_EXPAND_JS = """
<script>
(function () {
  document.querySelectorAll('svg').forEach(function (svg) {
    if (svg.closest('defs') || svg.parentElement.closest('svg')) return;
    try {
      var bb = svg.getBBox();
      if (!bb || (bb.width === 0 && bb.height === 0)) return;
      var pad = 14;
      var vb = svg.viewBox && svg.viewBox.baseVal;
      var has = vb && vb.width;
      var curX = has ? vb.x : 0, curY = has ? vb.y : 0;
      var curW = has ? vb.width : (parseFloat(svg.getAttribute('width')) || bb.width);
      var curH = has ? vb.height : (parseFloat(svg.getAttribute('height')) || bb.height);
      var minX = Math.min(curX, bb.x - pad), minY = Math.min(curY, bb.y - pad);
      var maxX = Math.max(curX + curW, bb.x + bb.width + pad);
      var maxY = Math.max(curY + curH, bb.y + bb.height + pad);
      var w = Math.ceil(maxX - minX), h = Math.ceil(maxY - minY);
      svg.setAttribute('viewBox', minX + ' ' + minY + ' ' + w + ' ' + h);
      svg.setAttribute('width', w);
      svg.setAttribute('height', h);
    } catch (e) {}
  });
})();
</script>
"""

PROBE_JS = """
<script>
(function () {
  function run() {
    var out = {};
    var de = document.documentElement, b = document.body;
    out.width = Math.ceil(Math.max(de.scrollWidth, b.scrollWidth, b.getBoundingClientRect().right));
    out.height = Math.ceil(Math.max(de.scrollHeight, b.scrollHeight, b.getBoundingClientRect().bottom));
    try { out.lint = (__ADC_DO_LINT__) ? window.__adcLint() : null; } catch (e) { out.lint = {error: String(e)}; }
    if (__ADC_DO_SVG__) {
      var svg = Array.prototype.find.call(document.querySelectorAll('body svg'),
                 function (s) { return s.id !== '__adc_defs' && !s.parentElement.closest('svg'); });
      if (svg && window.__adcInlineUses) window.__adcInlineUses(svg);
      if (svg) {
        var clone = svg.cloneNode(true);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
        var css = Array.prototype.map.call(document.querySelectorAll('style'),
                   function (s) { return s.textContent; }).join('\\n');
        var st = document.createElementNS('http://www.w3.org/2000/svg', 'style');
        st.textContent = css.replace(/\\bbody\\s*\\{[^}]*\\}/g, '') +
          '\\nsvg{background:#ffffff}';
        clone.insertBefore(st, clone.firstChild);
        var bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        var vb = svg.viewBox.baseVal;
        bg.setAttribute('x', vb.x); bg.setAttribute('y', vb.y);
        bg.setAttribute('width', vb.width); bg.setAttribute('height', vb.height);
        bg.setAttribute('fill', '#ffffff');
        clone.insertBefore(bg, st.nextSibling);
        out.svg = new XMLSerializer().serializeToString(clone);
      }
    }
    var pre = document.createElement('pre');
    pre.id = '__adc_out';
    pre.textContent = JSON.stringify(out);
    document.body.appendChild(pre);
  }
  run();
})();
</script>
"""


def find_browser() -> str:
    env = os.environ.get("CHROME_PATH")
    if env and (os.path.isfile(env) or shutil.which(env)):
        return shutil.which(env) or env
    candidates = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        "google-chrome", "google-chrome-stable", "chromium", "chromium-browser",
        "microsoft-edge", "msedge", "chrome",
    ]
    for c in candidates:
        if os.path.isfile(c):
            return c
        found = shutil.which(c)
        if found:
            return found
    raise FileNotFoundError(
        "No headless browser found. Install Edge/Chrome or set CHROME_PATH."
    )


def _inject(html_text: str, payload: str) -> str:
    if re.search(r"</body>", html_text, re.IGNORECASE):
        return re.sub(r"</body>", lambda _m: payload + "\n</body>", html_text,
                      count=1, flags=re.IGNORECASE)
    return html_text + payload


def _run_browser(browser, profile, extra_args, url, capture=False, timeout=60):
    cmd = [
        browser, "--headless", "--disable-gpu", "--hide-scrollbars",
        "--no-first-run", "--no-default-browser-check", "--disable-extensions",
        "--allow-file-access-from-files", f"--user-data-dir={profile}",
        *extra_args, url,
    ]
    if os.environ.get("ADC_NO_SANDBOX") == "1":
        cmd.insert(1, "--no-sandbox")
    try:
        r = subprocess.run(cmd, capture_output=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        raise RuntimeError(f"Browser timed out after {timeout}s: {' '.join(cmd[:2])}")
    if r.returncode != 0:
        err = r.stderr.decode("utf-8", "replace")[-1500:]
        raise RuntimeError(f"Browser exited with {r.returncode}:\n{err}")
    return r.stdout.decode("utf-8", "replace") if capture else None


SYMBOLS_SVG = SCRIPT_DIR.parent / "assets" / "symbols.svg"


def _with_symbols(html_text: str) -> str:
    """Auto-inject assets/symbols.svg right after <body> when the page uses
    <use href="#..."> but does not already contain the library."""
    if "__adc_defs" in html_text or not re.search(r"<use\b[^>]*href=\"#", html_text):
        return html_text
    lib = SYMBOLS_SVG.read_text(encoding="utf-8")
    lib = re.sub(r"^\s*<!--.*?-->\s*", "", lib, count=1, flags=re.S)
    m = re.search(r"<body[^>]*>", html_text, re.IGNORECASE)
    if not m:
        return lib + html_text
    return html_text[:m.end()] + "\n" + lib + "\n" + html_text[m.end():]


def print_lint(lint: dict) -> int:
    if not lint:
        return 0
    if "error" in lint:
        print(f"[lint] internal error: {lint['error']}")
        return 0
    issues = lint.get("issues", [])
    warns = [i for i in issues if i["level"] == "WARN"]
    infos = [i for i in issues if i["level"] == "INFO"]
    stats = lint.get("stats", {})
    print(f"[lint] {len(warns)} WARN, {len(infos)} INFO  "
          f"(wires={stats.get('segments', 0)} texts={stats.get('texts', 0)} "
          f"dots={stats.get('dots', 0)})")
    for i in warns + infos:
        print(f"  {i['level']:<4} {i['kind']:<14} {i['msg']}")
    if not issues:
        print("  OK - no geometry problems detected.")
    return len(warns)


def render(html_path, out_png, width=1280, height=900, want_svg=False,
           do_lint=True, scale=2):
    browser = find_browser()
    src = Path(html_path).resolve()
    dst = Path(out_png).resolve()
    dst.parent.mkdir(parents=True, exist_ok=True)
    html_text = _with_symbols(src.read_text(encoding="utf-8"))

    work = Path(tempfile.mkdtemp(prefix="adc_render_"))
    profile = work / "profile"
    try:
        # ---- Pass 1: probe page size (+ lint + svg) via --dump-dom -------------
        probe = PROBE_JS.replace("__ADC_DO_LINT__", "true" if do_lint else "false") \
                        .replace("__ADC_DO_SVG__", "true" if want_svg else "false")
        lint_tag = "<script>\n" + LINT_JS + "\n</script>\n"
        probe_html = _inject(html_text, AUTO_EXPAND_JS + lint_tag + probe)
        # write next to source so relative assets (images/css) still resolve
        probe_file = src.with_name(f".__adc_probe_{os.getpid()}.html")
        probe_file.write_text(probe_html, encoding="utf-8")
        try:
            dom = _run_browser(browser, profile,
                               [f"--window-size={max(width, 1280)},{max(height, 900)}",
                                "--virtual-time-budget=3000", "--dump-dom"],
                               probe_file.as_uri(), capture=True)
        finally:
            probe_file.unlink(missing_ok=True)

        m = re.search(r'<pre id="__adc_out">(.*?)</pre>', dom, re.S)
        info = json.loads(html.unescape(m.group(1))) if m else {}
        page_w = int(info.get("width") or width)
        page_h = int(info.get("height") or height)

        # ---- Pass 2: screenshot with a window large enough for the whole page --
        win_w = max(width, page_w + 40, 400)
        win_h = max(height, page_h + 40, 300)
        shot_file = src.with_name(f".__adc_shot_{os.getpid()}.html")
        shot_file.write_text(_inject(html_text, AUTO_EXPAND_JS), encoding="utf-8")
        raw_png = work / "raw.png"
        try:
            for _attempt in range(3):
                _run_browser(browser, profile,
                             [f"--force-device-scale-factor={scale}",
                              f"--window-size={win_w},{win_h}",
                              "--virtual-time-budget=3000",
                              f"--screenshot={raw_png}"],
                             shot_file.as_uri())
                img = Image.open(raw_png).convert("RGB")
                bg = Image.new("RGB", img.size, (255, 255, 255))
                bbox = ImageChops.difference(img, bg).getbbox()
                # content touching the right/bottom edge => window too small, grow & retry
                touch_r = bbox and bbox[2] >= img.width - 2
                touch_b = bbox and bbox[3] >= img.height - 2
                if not (touch_r or touch_b):
                    break
                win_w = int(win_w * (1.5 if touch_r else 1))
                win_h = int(win_h * (1.5 if touch_b else 1))
            else:
                print("[warn] content still touches the screenshot edge; output may be clipped")
        finally:
            shot_file.unlink(missing_ok=True)

        if bbox:
            pad = 12 * scale
            img = img.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad),
                            min(img.width, bbox[2] + pad), min(img.height, bbox[3] + pad)))
        img.save(dst, "PNG", optimize=True)
        print(f"Saved {dst} ({img.size[0]}x{img.size[1]})")

        if want_svg:
            if info.get("svg"):
                svg_path = dst.with_suffix(".svg")
                svg_path.write_text('<?xml version="1.0" encoding="UTF-8"?>\n' + info["svg"],
                                    encoding="utf-8")
                print(f"Saved {svg_path}")
            else:
                print("[warn] --svg requested but no <svg> element found")

        return print_lint(info.get("lint")) if do_lint else 0
    finally:
        shutil.rmtree(work, ignore_errors=True)


def main(argv):
    flags = {a for a in argv if a.startswith("--")}
    pos = [a for a in argv if not a.startswith("--")]
    scale = 2
    if "--scale" in flags:
        i = argv.index("--scale")
        scale = float(argv[i + 1])
        pos.remove(argv[i + 1])
    if len(pos) < 2:
        print(__doc__)
        return 1
    w = int(pos[2]) if len(pos) > 2 else 1280
    h = int(pos[3]) if len(pos) > 3 else 900
    n_warn = render(pos[0], pos[1], w, h, want_svg="--svg" in flags,
                    do_lint="--no-lint" not in flags, scale=scale)
    return 2 if ("--strict" in flags and n_warn) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
