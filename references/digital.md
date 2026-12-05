# Digital Electronics Templates & Patterns (数电常用图元)

Use `<use href="#..."/>` from [symbols.md](./symbols.md) on a `10px` grid.

## 1. Standard IC Box Rules (`160px` Wide, `20px` Pin Pitch)
- **Active-low convention (统一规范，不可混用)**:
  - On IC pins: **bubble-first** — place `<circle class="bubble" r="3.5"/>` on the box edge (`cx = x_left - 3.5` or `x_right + 3.5`), wire stops at the bubble edge, and write the plain pin name inside (`CLR`, `LD`, `Y0`) **without** an overbar.
  - Inside prose/subtitles or inside flip-flop Q′ text when no bubble is drawn: use an overbar (`<line class="ovl"/>`) or `Q'`.
- **Clock pin**: Place `<use href="#clk" x="x_left" y="y_pin"/>` on the box edge; pin name starts at `x_left + 12`.
- **Pin names**: `x_left + 8` (or `+ 12` for `CLK`), `x_right - 8` (`text-anchor="end"`). Pin numbers (if shown) sit outside the box near the stub.

## 2. Standard Digital IC Pinout Reference

| IC | Function | Left Inputs (Top → Bottom) | Right Outputs |
|---|---|---|---|
| **74HC161** | 4位同步二进制计数器 | `CLR` (bubble), `LD` (bubble), `CEP`, `CET`, `CLK` (`#clk`), `D3, D2, D1, D0` | `Q3, Q2, Q1, Q0`, `RCO` |
| **74LS85** | 4位数值比较器 | `A3..A0`, `B3..B0`, `I(A>B), I(A<B), I(A=B)` | `F(A>B), F(A<B), F(A=B)` |
| **74HC74** | 双 D 触发器 | `S_D` (bubble), `D`, `CLK` (`#clk`), `R_D` (bubble) | `Q`, `Q` (bubble) |
| **74HC153** | 双 4 选 1 MUX | `G` (bubble), `A1, A0`, `C3, C2, C1, C0` | `Y` |
| **74HC138** | 3-8 线译码器 | `S1`, `S2` (bubble), `S3` (bubble), `A2, A1, A0` | `Y0..Y7` (all bubble) |
| **74HC148** | 8-3 优先编码器 | `EI` (bubble), `I0..I7` (all bubble) | `A2, A1, A0, GS, EO` (all bubble) |
| **74HC42** | BCD 4-10 译码器 | `A3, A2, A1, A0` | `Y0..Y9` (all bubble) |
| **7448** | BCD-七段译码器 | `LT` (bubble), `RBI` (bubble), `BI/RBO` (bubble), `A3..A0` | `a, b, c, d, e, f, g` |
| **74LS194A** | 4位双向移位寄存器 | `CR` (bubble), `CLK` (`#clk`), `S1, S0`, `DSR, DSL`, `D3..D0` | `Q3, Q2, Q1, Q0` |
| **74LS283** | 4位超前进位加法器 | `A3..A0`, `B3..B0`, `C0` | `S3..S0`, `C4` |

```xml
<!-- Minimal 74HC138 snippet (box x=200..360, 20px pitch) -->
<rect x="200" y="60" width="160" height="220" rx="4" class="ic"/>
<text x="280" y="82" text-anchor="middle" class="lbl">74HC138</text>
<text x="280" y="96" text-anchor="middle" class="lbl-sub">3-8 线译码器</text>
<line x1="200" y1="104" x2="360" y2="104" stroke="#cbd5e1" stroke-width="1"/>
<!-- Active-high input at y=120; active-low input at y=140 -->
<line x1="180" y1="120" x2="200" y2="120" class="wire"/><text x="208" y="124" class="pin">S1</text>
<line x1="180" y1="140" x2="193" y2="140" class="wire"/><circle cx="196.5" cy="140" r="3.5" class="bubble"/><text x="208" y="144" class="pin">S2</text>
<!-- Active-low output at y=120 -->
<line x1="367" y1="120" x2="380" y2="120" class="wire"/><circle cx="363.5" cy="120" r="3.5" class="bubble"/><text x="352" y="124" text-anchor="end" class="pin">Y0</text>
```

## 3. Compact Feedback & Multi-IC Routing Rules (防绕线规范)
1. **Feedback Gate Placement — Top-Mounted & Left-Facing (`-l`)**:
   - In `74HC161` / `74LS194A` / `74HC74`, `CLR` and `LD` sit at the **top-left**. Place feedback gates (`#nand-l`, `#nand3-l`, `#nand4-l`, `#and-l`, `#not-l`, etc.) **above the IC** (`y_gate ≈ y_ic - 40`), with inputs on the right receiving `Q` taps (`20–40px` vertical drop from `Q` top) and the left output dropping straight down into `LD` / `CLR`.
   - **Forbidden**: placing a right-facing feedback gate *below* the IC and wrapping wires around the bottom perimeter and up across `D3..D0` and `CLK`.
2. **Exact Gate Input Count**: Use `#and3`/`#nand3`/`#and4`/`#nand4` (or `-l`) so drawn gate inputs match the equation (`Q4·Q2·Q1·Q0` → `#nand4-l`, not a 2-input gate with a 4-var label).
3. **Named Net Stubs for Multi-IC / High-Crossing Nets**:
   - When connecting cascaded ICs (`74HC161 + 74HC283`, dual `74HC161`, or `D3..D0` coding logic) would stretch a wire `>240px` or cross `≥3` horizontal buses, end the source and destination with short `20–30px` colored stubs and matching labels (e.g. `LD'` at the gate output and `LD'` at the `LD` pin) rather than dragging a full-canvas loop.

```xml
<!-- Top-mounted left-facing feedback for 74HC161 (IC x=140..300, y=100..340, LD at 140,170) -->
<!-- Nest fan-out columns from outer (top pin Q3) to inner (bottom pin Q1) to avoid wire crossings -->
<use href="#nand3-l" x="260" y="50"/>
<polyline points="300,150 340,150 340,30 260,30" class="wire-blue"/><!-- Q3 (outer) -> top in -->
<polyline points="300,190 330,190 330,50 260,50" class="wire-blue"/><!-- Q2 (mid)   -> mid in -->
<polyline points="300,230 320,230 320,70 260,70" class="wire-blue"/><!-- Q1 (inner) -> bot in -->
<polyline points="190,50 110,50 110,170 133,170" class="wire-red"/><!-- out -> LD' (0 crossings with CLK/D0-D3!) -->
```

## 4. Karnaugh Map (卡诺图 · 格雷码 `00, 01, 11, 10`)
- Cell size `40×40px` (`x=100..260`, `y=80..240` for 4-var; `y=80..160` for 3-var).
- **Gray code order is mandatory**: `00, 01, 11, 10`.
- Draw prime implicant loops as `<rect rx="14" fill="rgba(...,0.10)" stroke="..." stroke-width="1.8"/>` (use `.wire-blue`, `.wire-red`, `.wire-green` colors). Wrap-around loops split into two open-ended paths or dashed-edge rects.

```xml
<!-- 4-var K-map grid (AB rows, CD cols) -->
<rect x="100" y="80" width="160" height="160" class="comp"/>
<path d="M140,80 V240 M180,80 V240 M220,80 V240 M100,120 H260 M100,160 H260 M100,200 H260" stroke="#94a3b8" stroke-width="1"/>
<line x1="65" y1="45" x2="100" y2="80" class="wire" data-lint="skip"/>
<text x="64" y="74" class="lbl-italic">AB</text><text x="86" y="56" class="lbl-italic">CD</text>
<!-- Gray code headers -->
<g class="pin" text-anchor="middle">
  <text x="120" y="72">00</text><text x="160" y="72">01</text><text x="200" y="72">11</text><text x="240" y="72">10</text>
</g>
<g class="pin" text-anchor="end">
  <text x="92" y="104">00</text><text x="92" y="144">01</text><text x="92" y="184">11</text><text x="92" y="224">10</text>
</g>
<!-- Sample prime implicant loop covering m5, m7, m13, m15 -->
<rect x="140" y="120" width="80" height="80" rx="14" fill="rgba(37,99,235,0.10)" stroke="#2563eb" stroke-width="1.8"/>
```

## 5. Timing Waveform & FSM State Diagram
- **Timing Waveform**: Use `40px` or `50px` per clock period on the `10px` grid; shade high-level regions with `fill="rgba(37,99,235,0.10)"`.
- **FSM State Circle**: Radius `30px` (`fill="#ecfdf5" stroke="#059669" stroke-width="2"`), state code in bold `.lbl`, output/meaning in `.lbl-sub`. Use `marker-end="url(#arrow)"` on transition arcs.

```xml
<!-- Waveform grid & pulse -->
<line x1="120" y1="30" x2="120" y2="200" class="grid"/>
<rect x="120" y="60" width="160" height="30" fill="rgba(37,99,235,0.10)"/>
<polyline stroke="#2563eb" stroke-width="2" fill="none" points="120,90 120,60 280,60 280,90 400,90"/>

<!-- FSM state + self-loop -->
<circle cx="120" cy="100" r="30" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
<text x="120" y="96" text-anchor="middle" class="lbl" style="fill:#065f46;">11</text>
<text x="120" y="112" text-anchor="middle" class="lbl-sub" style="fill:#047857;">计数 (1)</text>
<path d="M98,78 C70,38 150,34 134,72" class="wire" marker-end="url(#arrow)"/>
```
