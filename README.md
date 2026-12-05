# analog-digital-circuit

**Deterministic HTML + Inline SVG Schematic Rendering Pipeline with Automated DOM Geometry Lint**

[English](README.md) | [简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.8+](https://img.shields.io/badge/Python-3.8%2B-3776AB.svg)](https://www.python.org/)
[![Symbols: 74](https://img.shields.io/badge/SVG%20Symbols-74-059669.svg)](examples/symbol_gallery.png)
[![Geometry Lint: 13 Rules](https://img.shields.io/badge/Geometry%20Lint-13%20Rules-2563eb.svg)](scripts/lint.js)

`analog-digital-circuit` generates publication- and textbook-grade **Analog & Digital Electronics** schematics, characteristic curves, Bode plots, Karnaugh maps, timing waveforms, and FSM state diagrams from deterministic HTML + inline SVG (`<use>` symbol primitives), rendered through a headless browser with automatic viewport expansion, 2×-DPI auto-cropping, standalone SVG export, and automated DOM/geometry linting.

---

## Why Deterministic HTML + `<use>` SVG?

Traditional programmatic diagramming tools (`schemdraw`, `CircuiTikZ`, `matplotlib`) often suffer from black-box auto-routing glitches on dense mixed-signal diagrams—labels colliding with wires, pseudo-bus artifacts, clipped canvases, and misaligned pins.

`analog-digital-circuit` eliminates black-box routing by pairing:
1. **A curated library of 74 grid-snapped SVG symbol primitives** ([`assets/symbols.svg`](assets/symbols.svg)) aligned to a `10px` coordinate grid (`5px` half-steps).
2. **A two-pass headless Chromium/Edge renderer** ([`scripts/render_png.py`](scripts/render_png.py)) that injects the symbol library, auto-expands `<svg>` viewBoxes to prevent clipping, captures a crisp `2×`-DPI PNG with smart white-margin cropping, and optionally exports a self-contained `.svg` with styles and `<use>` references inlined.
3. **A 13-rule DOM & geometry linter** ([`scripts/lint.js`](scripts/lint.js)) that inspects actual rendered bounding boxes (`getScreenCTM()` / `getBBox()`) to catch overlapping text, wire-over-component collisions, missing junction dots, dangling wire ends, U-turn detours, and slashed-zero fonts.
4. **AI-Agent ready**: Includes [`SKILL.md`](SKILL.md) and structured design references under [`references/`](references/) so coding agents (such as Grok Build, Claude Code, Codex, etc.) can author clean schematics directly.

---

## Visual Showcase

| Common-Emitter Voltage-Divider Amplifier | Transformer-Coupled LC Oscillator |
| :---: | :---: |
| ![Common-Emitter Amplifier](examples/analog_ce_amp.png) | ![Transformer LC Oscillator](examples/analog_transformer_osc.png) |

| 4-Bit Inverted R-2R Ladder DAC | 74HC161 Reversible Mod-N Counter |
| :---: | :---: |
| ![4-Bit R-2R DAC](examples/analog_r2r_dac.png) | ![74HC161 Counter](examples/digital_161_counter.png) |

Browse all **74 reusable `<use>` symbols** and pin coordinates in [`examples/symbol_gallery.png`](examples/symbol_gallery.png).

---

## Pipeline Architecture

```text
  input.html (<use href="#..."> on 10px grid)
       │
       ▼
  [1] Symbol Auto-Injection  ──► injects assets/symbols.svg into <body>
       │
       ▼
  [2] Pass 1: DOM Probe      ──► expands SVG viewBox + runs 13-rule lint.js
       │                         + optionally serializes standalone .svg
       ▼
  [3] Pass 2: Headless Shot  ──► 2×-DPI screenshot (retries if edge clipped)
       │                         + Pillow white-background auto-crop (24px pad)
       ▼
  output.png + output.svg + Geometry Lint Report
```

---

## Requirements

| Dependency | Purpose | Required |
| :--- | :--- | :---: |
| Python 3.8+ | Run rendering and gallery scripts | Yes |
| Pillow (`pip install -r requirements.txt`) | White-background compositing & auto-cropping | Yes |
| Microsoft Edge / Google Chrome / Chromium | Headless DOM probing, bounding-box lint, and 2×-DPI capture | Yes |

Environment variables:
- `CHROME_PATH`: Explicit path to `msedge`, `chrome`, or `chromium` binary if not in standard system paths.
- `ADC_NO_SANDBOX=1`: Automatically passes `--no-sandbox` to the browser (useful in Docker/CI Linux containers).

---

## Quick Start

### 1. Install dependencies

```bash
pip install -r requirements.txt
```

### 2. Render a schematic (PNG + standalone SVG + strict lint)

```bash
python scripts/render_png.py examples/analog_ce_amp.html out/ce_amp.png --svg --strict
```

### CLI Options

```text
python scripts/render_png.py <input.html> <output.png> [width] [height] [options]

Options:
  --svg        Also export standalone vector <output>.svg (inlines CSS & <use>)
  --strict     Exit with code 2 if lint.js reports any WARN
  --no-lint    Skip geometry linting
  --scale N    Device scale factor (default: 2)
```

### Regenerate the Symbol Gallery

If you edit [`assets/symbols.svg`](assets/symbols.svg), regenerate [`examples/symbol_gallery.html`](examples/symbol_gallery.html) and render it with:

```bash
python scripts/make_gallery.py
python scripts/render_png.py examples/symbol_gallery.html examples/symbol_gallery.png --svg
```

---

## Automated Geometry Lint Rules (`scripts/lint.js`)

| Level | Rule ID | Description |
| :--- | :--- | :--- |
| `WARN` | `text-over-wire` | Label bounding box intersects a `.wire*` segment or `.ic` border |
| `WARN` | `text-over-comp` | External label overlaps a `<use>` component body |
| `WARN` | `text-overlap` | Two text labels overlap each other |
| `WARN` | `wire-over-comp` | User wire crosses a component body or `.ic` interior |
| `WARN` | `detour-wire` | Open wire takes an unnecessary U-turn (`>220px` beyond Manhattan distance) |
| `WARN` | `long-wire` | Bare point-to-point span `>=360px` without intermediate nodes |
| `WARN` | `wire-crossings` | Single wire crosses `>=4` orthogonal wires |
| `WARN` | `junction-no-dot` | `>=3` wire directions meet at a point without a junction dot |
| `WARN` | `dot-not-junction` | Junction dot placed on a corner, pass-through, or endpoint (`1–2` directions) |
| `WARN` | `dangling-end` | Wire endpoint terminates without touching a wire, symbol, terminal, or label |
| `WARN` | `slashed-zero` | Uses `Consolas` or `Cascadia` (renders `0` similar to `ø`) |
| `INFO` | `raw-underscore` | Literal `_` subscript (e.g., `R_L`) instead of `<tspan class="sub">` or Unicode |
| `INFO` | `off-grid` | Wire endpoint deviates from the `5px` half-grid |

> **Note on `--strict`:** Use `--strict` for finished schematics. Standalone symbol fragments, plot axes/curves, or polygon vertices legitimately trigger `dangling-end`, `junction-no-dot`, or `dot-not-junction`. Decorative strokes (e.g., K-map corner slashes) can opt out with `data-lint="skip"`.

---

## Project Structure

```text
analog-digital-circuit/
├── .github/workflows/ci.yml      # GitHub Actions CI (headless Chrome + unittest)
├── SKILL.md                      # AI Agent skill specification & layout rules
├── README.md                     # Project documentation (English)
├── README.zh-CN.md               # Project documentation (简体中文)
├── LICENSE                       # MIT License
├── pyproject.toml                # Project metadata
├── requirements.txt              # Python dependencies
├── assets/
│   ├── base.css                  # Shared typography & semantic wire color classes
│   └── symbols.svg               # 74 grid-aligned <use> SVG symbol definitions
├── references/
│   ├── symbols.md                # Base HTML template & symbol pinout reference
│   ├── analog.md                 # Analog templates (small-signal, OCL/OTL, 555, R-2R)
│   ├── digital.md                # Digital templates (10 standard ICs, K-maps, FSM)
│   └── curves.md                 # VTC/IV/Schmitt hysteresis & Bode plot formulas
├── scripts/
│   ├── render_png.py             # Two-pass headless renderer, auto-cropper & SVG exporter
│   ├── lint.js                   # 13-rule DOM & SVG geometry linter
│   └── make_gallery.py           # Generates examples/symbol_gallery.html
├── examples/
│   ├── analog_ce_amp.html/.png/.svg
│   ├── analog_r2r_dac.html/.png/.svg
│   ├── analog_transformer_osc.html/.png/.svg
│   ├── digital_161_counter.html/.png/.svg
│   └── symbol_gallery.html/.png/.svg
└── tests/
    └── test_pipeline.py          # End-to-end symbol, render & strict-lint test suite
```

---

## Running Tests

```bash
python -m unittest discover -s tests -v
```

On Linux / headless containers without user namespaces, set `ADC_NO_SANDBOX=1`:

```bash
ADC_NO_SANDBOX=1 python -m unittest discover -s tests -v
```

---

## License

Released under the [MIT License](LICENSE).
