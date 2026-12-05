---
name: analog-digital-circuit
description: >-
  Draw textbook-grade Analog & Digital Electronics (模电 + 数电) schematics,
  characteristic curves, Bode plots, Karnaugh maps, timing waveforms, and FSM
  state diagrams using deterministic HTML+SVG (<use> symbol library) and render
  them to 2x-DPI auto-cropped PNGs/SVGs with automated geometry lint.
  Use whenever asked to 画电路图, 画原理图, 微变等效电路, 特性曲线, 波特图,
  卡诺图, 时序波形图, 状态转移图, BJT/MOSFET/JFET amplifiers, op-amps,
  transformers, OCL/OTL, 555 timers, R-2R DAC, 74HC161/74LS85/74HC138/74HC74,
  or logic gates for Obsidian and study notes.
---

# Analog & Digital Circuit Diagram Skill (数模电通用画图技能)

Generate crisp, textbook-grade **Analog (模电)** and **Digital (数电)** circuit
schematics, characteristic curves, Bode plots, Karnaugh maps, timing waveforms,
and FSM state diagrams via HTML+SVG `<use>` primitives, then render and lint
them to high-DPI PNGs (and optional SVGs).

## Core Principles
1. **Direct HTML + Inline SVG `<use>` — No Black-Box Auto-Routers**: Place pre-verified `<use href="#..."/>` symbols from [assets/symbols.svg](./assets/symbols.svg) on a `10px` grid and connect pins with orthogonal `<line>` / `<polyline>` segments. `render_png.py` auto-injects `symbols.svg` at render time.
2. **Textbook-Accurate Symbols**:
   - **Analog (童诗白《模电》风)**: Rectangular resistors (`12×36`), BJT without outer circle, op-amp triangles, transformer with double core bars & polarity dots, 3-bar signal ground, **diamond** controlled sources (`#dvs-v`, `#dcs-v`), FETs with correct bulk/gate arrows, Q-point projection dashes, and exact-scale Bode plots.
   - **Digital (阎石《数电》风)**: Logic gates (`&`, `≥1`, `=1`), flip-flops (`#dff`, `#jkff`), IC blocks (`160px` wide, `20px` pin pitch) with **bubble-first** active-low pins (`<circle class="bubble">` outside the border, no redundant overbar) and `#clk` triangles.
3. **Semantic Color Hierarchy** (`#ffffff` background, crisp in light & dark Obsidian):
   - `#1e293b` (`.wire`): Main circuit, power, and ground lines
   - `#2563eb` (`.wire-blue`): Control/enable/signal-path highlights (`Q3`, AC path, virtual-GND bus)
   - `#dc2626` (`.wire-red`): Active-low load/clear feedback, negative feedback, `+U_REF`
   - `#059669` (`.wire-green`): Data/secondary feedback or bias path

## Workflow

### Step 1: Verify Circuit Topology & Equations First
- **Digital**: Verify truth table, $\overline{LD}/\overline{CLR}$ equations, $D_3\text{–}D_0$, active-low bubbles, and cascade inputs (`74LS85`: `I(A>B)=0, I(A<B)=0, I(A=B)=1`).
- **Analog**: Verify BJT/MOS polarity, electrolytic `+`, diode cathode bar, op-amp `+`/`−`, transformer dot convention, and R-2R `U_REF` vs. virtual-GND summing bus.

### Step 2: Load Only the Reference You Need & Compose HTML+SVG
Read only the relevant guide(s):
- **Base template & all 74 `<use>` symbol pinouts** (incl. left-facing `-l` feedback gates & 3/4-input gates): [references/symbols.md](./references/symbols.md) (visual sheet: [examples/symbol_gallery.png](./examples/symbol_gallery.png))
- **Analog circuits** (small-signal, OCL/OTL, bridge rectifier, 555, 4-bit R-2R DAC): [references/analog.md](./references/analog.md)
- **Digital circuits** (IC pinouts, top-feedback routing, Karnaugh maps, waveforms, FSM): [references/digital.md](./references/digital.md)
- **Characteristic curves & Bode plots**: [references/curves.md](./references/curves.md)

Complete `<use>` examples:
- [examples/analog_ce_amp.html](./examples/analog_ce_amp.html)
- [examples/analog_transformer_osc.html](./examples/analog_transformer_osc.html)
- [examples/analog_r2r_dac.html](./examples/analog_r2r_dac.html)
- [examples/digital_161_counter.html](./examples/digital_161_counter.html)

**Strict Layout & Routing Rules:**
1. **Snap to `10px` grid** (`5px` half-steps allowed).
2. **Orthogonal wires only**: always place `<circle r="2.6" class="dot">` at T-junctions, never at pass-through crossings.
3. **Compact layout & short direct routing (防拉长、防绕路)**:
   - Keep bare point-to-point wire spans tight (`20–50px` between adjacent parts; avoid `>160px` stretched spans or half-empty canvas margins). Align shared `gnd` symbols to a uniform bottom rail.
   - **Feedback paths use left-facing symbols (`-l`) over the top**: Never place a right-facing gate below an IC and loop wires around the bottom perimeter across `CLK`/`D3..D0`. Place `#nand-l` / `#and-l` / `#or-l` / `#nor-l` / `#not-l` / `#opamp-l` **above** the IC/stage so outputs feed directly down into `CLR`/`LD`/`−`.
   - **Use named net-stub labels for dense multi-IC feedback**: When a return wire would still exceed `240px` or cross `≥3` parallel buses (e.g. cascaded `74HC161 + 74HC283`), terminate both ends with `20–30px` stubs and matching net labels (e.g. `LD'`, `Q3`) instead of perimeter detours.
4. **No component or text collisions**: Never cross any wire across a component body (`.comp`, `.gate`, `.ic` interior) or place text across a wire/IC border. Use `.lbl-italic` (`Times New Roman`) with `<tspan class="sub" dy="3">` for subscripts (never raw `R_L`/`t_w` in SVG text/subtitles), and never use `Consolas`/`Cascadia` (slashed `0`) or `Georgia` (old-style digits).

### Step 3: Render & Auto-Lint
Invoke `render_png.py` using its **full path inside this skill directory** (since your working directory is usually the user's project, not this skill):
```bash
python <SKILL_DIR>/scripts/render_png.py <input.html> <output.png> [--svg] [--strict]
```
- Two-pass headless Edge/Chrome (`2×` DPI): probes actual page bounds first (never clips wide figures), auto-crops with `24px` padding, and runs `lint.js` to flag `text-over-wire`, `text-over-comp`, `text-overlap`, `wire-over-comp`, `detour-wire`, `long-wire`, `wire-crossings`, `junction-no-dot`, `dot-not-junction`, `dangling-end`, and `slashed-zero`.
- Pass `--svg` to also emit a standalone `<output>.svg`, and `--strict` to fail if any `WARN` is reported.
- **`--strict` is for finished schematics, not fragments.** Standalone symbols, plot fragments (axes / curves) and polygon vertices legitimately report `dangling-end`, `junction-no-dot` or `dot-not-junction`. Mark decorative strokes (K-map corner slash, axis ticks) with `data-lint="skip"`; curves crossing an axis do **not** get junction dots.

### Step 4: Mandatory Visual Self-Inspection
Fix any `WARN` reported by `lint.js`, then open `<output.png>` with your image-reading tool to verify title visibility, label readability, arrow/bubble/dot accuracy, and equation consistency before delivering.
