# Base Template & `<use>` Symbol Reference

Every schematic uses [assets/base.css](../assets/base.css) and `<use href="#...">` primitives from [assets/symbols.svg](../assets/symbols.svg). `scripts/render_png.py` automatically injects `assets/symbols.svg` whenever `<use href="#...">` is present, so your HTML stays short and clean.

## 1. Base HTML + CSS Template

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #ffffff; color: #0f172a;
      font-family: "Microsoft YaHei", "PingFang SC", "Segoe UI", "Noto Sans CJK SC", sans-serif;
      display: inline-block; padding: 16px 20px;
    }
    .title    { font-size: 15px; font-weight: 700; color: #0f172a; margin-bottom: 3px; }
    .subtitle { font-size: 12px; color: #475569; margin-bottom: 10px; font-variant-numeric: lining-nums; }
    svg text {
      font-family: "Segoe UI", "Microsoft YaHei", "PingFang SC", "Helvetica Neue", Arial, sans-serif;
      font-variant-numeric: lining-nums tabular-nums;
    }
    .wire       { stroke: #1e293b; stroke-width: 1.6; fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .wire-blue  { stroke: #2563eb; stroke-width: 1.8; fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .wire-red   { stroke: #dc2626; stroke-width: 1.7; fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .wire-green { stroke: #059669; stroke-width: 1.7; fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .guide      { stroke: #64748b; stroke-width: 1.1; fill: none; stroke-dasharray: 4 3; }
    .grid       { stroke: #e2e8f0; stroke-width: 1; fill: none; stroke-dasharray: 3 3; }
    .comp       { fill: #ffffff; stroke: #1e293b; stroke-width: 1.6; stroke-linejoin: round; }
    .gate       { fill: #f8fafc; stroke: #1e293b; stroke-width: 1.6; stroke-linejoin: round; }
    .ic         { fill: #f8fafc; stroke: #0f172a; stroke-width: 2; }
    .pin        { fill: #0f172a; font-size: 11px; }
    .pinno      { fill: #64748b; font-size: 9.5px; }
    .lbl        { fill: #0f172a; font-size: 12px; font-weight: 700; }
    .lbl-italic { fill: #0f172a; font-size: 13px; font-style: italic; font-family: "Times New Roman", Times, "STIX Two Text", serif; }
    .lbl-sub    { fill: #475569; font-size: 10.5px; }
    .sub        { font-size: 9px; font-style: normal; }
    .dot        { fill: #1e293b; }
    .dot-blue   { fill: #2563eb; }
    .dot-red    { fill: #dc2626; }
    .dot-green  { fill: #059669; }
    .bubble     { fill: #ffffff; stroke: #1e293b; stroke-width: 1.5; }
    .ovl        { stroke: #0f172a; stroke-width: 1; }
  </style>
</head>
<body>
  <div class="title">图标题</div>
  <div class="subtitle">关键公式 / 说明</div>
  <svg width="760" height="360" viewBox="0 0 760 360" xmlns="http://www.w3.org/2000/svg">
    <!-- Place <use href="#..." x="100" y="120"/> and orthogonal <line>/<polyline> here -->
  </svg>
</body>
</html>
```

> **Font Rule**: Never use `Consolas` or `Cascadia` (slashed `0` reads as `ø`), and never use `Georgia` (old-style descending digits). Use `"Segoe UI", "Microsoft YaHei"` for UI/numbers and `"Times New Roman", Times, serif` for italic math/component variables (`.lbl-italic`).

---

## 2. How to Place, Rotate & Mirror `<use>` Symbols

All pins are defined on a `10px` grid relative to the `<use x="X" y="Y"/>` origin:
- **Standard placement**: `<use href="#res-v" x="200" y="100"/>` → top pin at `(200, 100)`, bottom pin at `(200, 160)`.
- **Rotate 90° around origin `(X, Y)`**:
  - `transform="rotate(-90 X Y)"` turns a vertical symbol horizontal with the first pin on the left.
  - `transform="rotate(90 X Y)"` turns a horizontal symbol vertical pointing down.
  - `transform="rotate(180 X Y)"` flips direction (e.g., `diode-h` pointing left, `dcs-v` arrow pointing up).
- **Mirror horizontally around `x = X`**: `transform="matrix(-1 0 0 1 2X 0)"` (e.g., BJT facing left).
- **Flip op-amp `+`/`−` vertically around `y = Y`**: `transform="matrix(1 0 0 -1 0 2Y)"`.
- **Component labels**: Use `.lbl-italic` with `<tspan class="sub" dy="3">...</tspan>`, e.g.:
  ```xml
  <text x="190" y="138" text-anchor="middle" class="lbl-italic">R<tspan class="sub" dy="3">b1</tspan></text>
  ```

---

## 3. Complete Symbol Pinout Table (74 Symbols)

See [examples/symbol_gallery.png](../examples/symbol_gallery.png) for a visual cheat sheet.

### 3.1 Passive Two-Terminal & Switches
| ID | Description | Pin 1 | Pin 2 | Extra Pin(s) |
|---|---|---|---|---|
| `res-h` / `res-v` | 矩形电阻 (`12×36`) | `(0,0)` | `(60,0)` / `(0,60)` | — |
| `pot-v` | 电位器 | `(0,0)` top | `(0,60)` bottom | `(20,30)` wiper |
| `cap-h` / `cap-v` | 无极性电容 | `(0,0)` | `(60,0)` / `(0,60)` | — |
| `ecap-h` / `ecap-v` | 电解电容 (`+` 在 Pin 1) | `(0,0)` `+` | `(60,0)` / `(0,60)` `−` | — |
| `ind-h` / `ind-v` | 电感 (4 弧) | `(0,0)` | `(60,0)` / `(0,60)` | — |
| `xtal-h` | 石英晶体谐振器 | `(0,0)` | `(60,0)` | — |
| `sw-h` | 单刀单掷开关 (SPST) | `(0,0)` | `(60,0)` | — |
| `spdt-v` | 单刀双掷开关 (SPDT) | `(0,0)` common | `(-20,50)` left throw (connected) | `(20,50)` right throw |

### 3.2 Diodes & Sources
| ID | Description | Pin 1 | Pin 2 | Notes |
|---|---|---|---|---|
| `diode-h` / `diode-v` | 二极管 | `(0,0)` Anode | `(60,0)` / `(0,60)` Cathode | White fill blocks wires |
| `zener-h` / `zener-v` | 稳压二极管 | `(0,0)` Anode | `(60,0)` / `(0,60)` Cathode | — |
| `led-v` | 发光二极管 | `(0,0)` Anode | `(0,60)` Cathode | Light arrows on right |
| `vsrc-v` | 独立电压源 | `(0,0)` `+` | `(0,60)` `−` | Circle `r=15` |
| `isrc-v` | 独立电流源 | `(0,0)` arrow tip | `(0,60)` tail | Arrow points up |
| `acsrc-v` | 正弦交流源 | `(0,0)` | `(0,60)` | Sine wave inside |
| `bat-v` | 直流电池 | `(0,0)` `+` (long) | `(0,60)` `−` (short/thick) | — |
| `dvs-v` | 菱形受控电压源 (VCVS/CCVS) | `(0,0)` `+` | `(0,60)` `−` | Textbook diamond |
| `dcs-v` | 菱形受控电流源 (VCCS/CCCS) | `(0,0)` tail | `(0,60)` arrow tip | Arrow points down |

### 3.3 Ground, Terminals, Transistors, Op-Amp, Transformer
| ID | Description | Origin `(0,0)` | Other Pins | Notes |
|---|---|---|---|---|
| `gnd` | 三横线信号地 | Top lead `(0,0)` | — | — |
| `term` | 空心端子圆 (`+VCC`, `u_i`, `u_o`) | Center `(0,0)` | — | `r=3.5` |
| `dot` | 节点黑点 | Center `(0,0)` | — | `r=2.6` |
| `npn` / `npn-l` | NPN 三极管 (无外圆圈, 右/左向) | Base `(0,0)` | C `(±30,-30)`, E `(±30,30)` | Outward emitter arrow (`-l` faces left) |
| `pnp` / `pnp-l` | PNP 三极管 (无外圆圈, 右/左向) | Base `(0,0)` | E `(±30,-30)`, C `(±30,30)` | Inward emitter arrow (`-l` faces left) |
| `nmos` | 增强型 NMOS | Gate `(0,0)` | D `(40,-30)`, S `(40,30)` | Broken channel, bulk→S |
| `nmos-d` | 耗尽型 NMOS | Gate `(0,0)` | D `(40,-30)`, S `(40,30)` | Solid channel, bulk→S |
| `pmos` | 增强型 PMOS | Gate `(0,0)` | S `(40,-30)`, D `(40,30)` | Source on top, arrow out |
| `njfet` | N 沟道 JFET | Gate `(0,0)` | D `(40,-30)`, S `(40,30)` | Gate arrow in |
| `pjfet` | P 沟道 JFET | Gate `(0,0)` | S `(40,-30)`, D `(40,30)` | Gate arrow out |
| `opamp` / `opamp-l` | 集成运放 (右/左向) | Center `x=0` | `−` `(0,-20)`, `+` `(0,20)`, Out `(±100,0)` | Flip `+/−` with `matrix(1 0 0 -1 0 2Y)` |
| `xfmr` | 变压器 (双磁芯) | Primary top `(0,0)` | P2 `(0,60)`, S1 `(30,0)`, S2 `(30,60)` | Polarity dots at `(-7,7)` & `(37,7)` |

### 3.4 Logic Gates & Flip-Flops (Right-Facing & Left-Facing `-l` for Feedback)
> **Feedback Rule**: Never mirror/rotate a right-facing gate with `scale(-1,1)` or `rotate(180)` (it mirrors `&`/`≥1` text). Use the native `-l` variants below for feedback paths so inputs are on the right and outputs go left!

| ID | Description | Inputs | Output / Control |
|---|---|---|---|
| `and` / `nand` | 2输入与门 / 与非门 (右向) | `(0,-10)`, `(0,10)` | Out `(70,0)` |
| `or` / `nor` | 2输入或门 / 或非门 (右向) | `(0,-10)`, `(0,10)` | Out `(70,0)` |
| `xor` / `xnor` | 2输入异或 / 同或门 (右向) | `(0,-10)`, `(0,10)` | Out `(70,0)` |
| `not` / `buf` | 非门 / 缓冲器 (右向) | `(0,0)` | Out `(60,0)` |
| `and-l` / `nand-l` | 2输入与门 / 与非门 (**左向反馈**) | `(0,-10)`, `(0,10)` | Out `(-70,0)` |
| `or-l` / `nor-l` | 2输入或门 / 或非门 (**左向反馈**) | `(0,-10)`, `(0,10)` | Out `(-70,0)` |
| `xor-l` / `xnor-l` | 2输入异或 / 同或门 (**左向反馈**) | `(0,-10)`, `(0,10)` | Out `(-70,0)` |
| `not-l` / `buf-l` | 非门 / 缓冲器 (**左向反馈**) | `(0,0)` | Out `(-60,0)` |
| `and3` / `nand3` / `or3` / `nor3` | 3输入门 (右向) | `(0,-20)`, `(0,0)`, `(0,20)` | Out `(70,0)` |
| `and3-l` / `nand3-l` / `or3-l` / `nor3-l` | 3输入门 (**左向反馈**) | `(0,-20)`, `(0,0)`, `(0,20)` | Out `(-70,0)` |
| `and4` / `nand4` / `or4` / `nor4` | 4输入门 (右向) | `(0,-30)`, `(0,-10)`, `(0,10)`, `(0,30)` | Out `(70,0)` |
| `and4-l` / `nand4-l` / `or4-l` / `nor4-l` | 4输入门 (**左向反馈**) | `(0,-30)`, `(0,-10)`, `(0,10)`, `(0,30)` | Out `(-70,0)` |
| `tribuf` / `tribuf-n` | 三态门 (高/低有效使能) | `(0,0)` | Out `(60,0)`, EN `(30,-30)` |
| `tg` | CMOS 传输门 | `(0,0)` | Out `(60,0)`, `C'` `(30,-30)`, `C` `(30,30)` |
| `dff` | D 触发器 | `D` `(0,-20)`, `CLK` `(0,20)` | `Q` `(100,-20)`, `Q'` `(100,20)`, `S'` `(50,-60)`, `R'` `(50,60)` |
| `jkff` | JK 触发器 | `J` `(0,-20)`, `CLK` `(0,0)`, `K` `(0,20)` | `Q` `(100,-20)`, `Q'` `(100,20)`, `S'` `(50,-60)`, `R'` `(50,60)` |
| `clk` | 时钟边沿三角 | Left edge `(0,0)` | For custom IC boxes |
