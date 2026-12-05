# Analog Electronics Templates & Patterns (模电常用电路)

Use `<use href="#..."/>` from [symbols.md](./symbols.md) on a `10px` grid.

## 1. Small-Signal Equivalent Circuit (微变等效电路)
Key textbook rules (童诗白《模电》):
- DC sources (`+V_CC`) → short to `GND`; large coupling/bypass capacitors → short.
- BJT → `r_be` (horizontal `#res-h`) between B and E, plus **diamond** `#dcs-v` (`β i_b`) between C and E.
- FET → open gate (`G`), **diamond** `#dcs-v` (`g_m u_gs`) between D and S, optional `r_ds` in parallel.
- Mark input current `i_b` / `u_be` / `u_gs` with `.wire-blue` / `.wire-red` arrows where helpful.

```xml
<!-- BJT Hybrid-π small-signal core: B at (180,100), E bus at y=180, C at (320,100) -->
<use href="#res-h" x="200" y="100"/><!-- r_be -->
<line x1="180" y1="100" x2="200" y2="100" class="wire-blue"/>
<line x1="260" y1="100" x2="260" y2="180" class="wire"/>
<use href="#dcs-v" x="320" y="110"/><!-- βi_b pointing down -->
<line x1="320" y1="100" x2="320" y2="110" class="wire"/>
<line x1="320" y1="170" x2="320" y2="180" class="wire"/>
```

## 2. OCL / OTL Complementary Output Pair (互补对称功放对管)
NPN on top, PNP on bottom; bases tied (or separated by `V_BE` multiplier); emitters tied to output midpoint (`.wire-blue` + `.dot-blue`).

```xml
<line x1="220" y1="100" x2="220" y2="180" class="wire"/>
<use href="#npn" x="220" y="100"/>
<use href="#pnp" x="220" y="180"/>
<line x1="250" y1="130" x2="250" y2="150" class="wire"/>
<circle cx="250" cy="140" r="2.6" class="dot-blue"/>
<line x1="250" y1="140" x2="320" y2="140" class="wire-blue"/>
```

## 3. Bridge Rectifier + Filter + 3-Terminal Regulator (桥式整流滤波稳压)
Diamond center `(240, 140)`, radius `40`:
- Top `(240, 100)` = `+`, Bottom `(240, 180)` = `−`, Left `(200, 140)` & Right `(280, 140)` = AC `~`.
- All cathodes point toward `+` or away from `−` (white-filled diode triangles cover the diagonal wires).

```xml
<line x1="240" y1="100" x2="280" y2="140" class="wire"/>
<line x1="280" y1="140" x2="240" y2="180" class="wire"/>
<line x1="240" y1="180" x2="200" y2="140" class="wire"/>
<line x1="200" y1="140" x2="240" y2="100" class="wire"/>
<!-- Four diodes (center of each edge, rotated ±45° / ±135°) -->
<g transform="translate(220,120) rotate(-45)"><polygon points="-8,-5 -8,5 2,0" class="comp"/><line x1="2" y1="-5" x2="2" y2="5" stroke="#1e293b" stroke-width="1.8"/></g>
<g transform="translate(260,120) rotate(-135)"><polygon points="-8,-5 -8,5 2,0" class="comp"/><line x1="2" y1="-5" x2="2" y2="5" stroke="#1e293b" stroke-width="1.8"/></g>
<g transform="translate(260,160) rotate(-45)"><polygon points="-8,-5 -8,5 2,0" class="comp"/><line x1="2" y1="-5" x2="2" y2="5" stroke="#1e293b" stroke-width="1.8"/></g>
<g transform="translate(220,160) rotate(-135)"><polygon points="-8,-5 -8,5 2,0" class="comp"/><line x1="2" y1="-5" x2="2" y2="5" stroke="#1e293b" stroke-width="1.8"/></g>
<circle cx="240" cy="100" r="2.6" class="dot"/><circle cx="240" cy="180" r="2.6" class="dot"/>
<circle cx="200" cy="140" r="2.6" class="dot"/><circle cx="280" cy="140" r="2.6" class="dot"/>
```

## 4. 555 Timer IC Block (8-Pin Standard Layout, `20px` Pin Pitch)
Body `x=200..330, y=80..230`. Active-low pins (`4 RESET`, `2 TRIG`) use external bubbles (`r=3.5`) without redundant overbars. Place the `555` title at `y=130` (below the `y=104` top-pin divider) so it never collides with `V_CC` / `RESET` labels.

```xml
<rect x="200" y="80" width="130" height="150" rx="4" class="ic"/>
<line x1="200" y1="104" x2="330" y2="104" stroke="#cbd5e1" stroke-width="1"/>
<text x="275" y="128" text-anchor="middle" class="lbl">555</text>
<!-- Top: 8 VCC (235,80), 4 RESET' (295,80) -->
<line x1="235" y1="60" x2="235" y2="80" class="wire"/><text x="235" y="54" text-anchor="middle" class="pinno">8</text><text x="235" y="96" text-anchor="middle" class="pin">V<tspan class="sub" dy="3">CC</tspan></text>
<line x1="295" y1="60" x2="295" y2="73" class="wire-red"/><circle cx="295" cy="76.5" r="3.5" class="bubble"/><text x="295" y="54" text-anchor="middle" class="pinno">4</text><text x="295" y="96" text-anchor="middle" class="pin">RESET</text>
<!-- Left: 7 DIS (130), 6 THR (150), 2 TRIG' (170), 5 CO (190) -->
<line x1="180" y1="130" x2="200" y2="130" class="wire"/><text x="176" y="134" text-anchor="end" class="pinno">7</text><text x="208" y="134" class="pin">DIS</text>
<line x1="180" y1="150" x2="200" y2="150" class="wire"/><text x="176" y="154" text-anchor="end" class="pinno">6</text><text x="208" y="154" class="pin">THR</text>
<line x1="180" y1="170" x2="193" y2="170" class="wire-red"/><circle cx="196.5" cy="170" r="3.5" class="bubble"/><text x="176" y="174" text-anchor="end" class="pinno">2</text><text x="208" y="174" class="pin">TRIG</text>
<line x1="180" y1="190" x2="200" y2="190" class="wire"/><text x="176" y="194" text-anchor="end" class="pinno">5</text><text x="208" y="194" class="pin">CO</text>
<!-- Right: 3 Q (160) | Bottom: 1 GND (265,230) -->
<line x1="330" y1="160" x2="350" y2="160" class="wire"/><text x="354" y="164" class="pinno">3</text><text x="322" y="164" text-anchor="end" class="pin">Q</text>
<line x1="265" y1="230" x2="265" y2="250" class="wire"/><text x="273" y="246" class="pinno">1</text><text x="265" y="222" text-anchor="middle" class="pin">GND</text>
```

## 5. Compact Analog Routing Rules (模电紧凑走线规范)
- **No wire through component bodies**: Route bypass/feedback wires around resistors, pots, and transistors (`≥20px` clearance), never through `rect`/`polygon` bodies.
- **Tight stage spacing**: Keep horizontal spacing between `u_i` → coupling cap → transistor/op-amp → load `R_L` → `u_o` at `20–50px` wire gaps; align all `gnd` symbols on a shared horizontal rail (`y_gnd`).
- **Symmetric / feedback stages**: Use `#npn-l`, `#pnp-l`, or `#opamp-l` for differential pairs or reverse feedback stages instead of long perimeter crossovers.
- **Center single-branch circuits**: Keep the circuit centered inside `viewBox` (avoid leaving >30% blank margin on one side).

## 5. 4-Bit Inverted R-2R Ladder DAC (4 位倒 T 形电阻网络 DAC)
Topology check:
- Leftmost termination `2R` connects Node 0 to `GND` (ensures every node looking left sees `2R`).
- Horizontal `R` resistors connect Nodes `0—1—2—3`.
- **Node 3 (MSB, rightmost)** connects directly to `+U_REF` (never to op-amp `−`).
- **Four** vertical `2R` legs drop from Nodes `0..3`, each into an SPDT switch (`S_0..S_3`, controlled by `d_0..d_3`):
  - Left throw (`d_i = 1`) → blue virtual-GND summing bus (`ΣI`) → op-amp `−` input.
  - Right throw (`d_i = 0`) → `GND`.
- Equation (`R_f = R`): `u_O = −(U_REF / 16)·(8 d_3 + 4 d_2 + 2 d_1 + d_0)`.

```xml
<!-- Left 2R termination to GND at Node 0 (160,80) -->
<use href="#res-h" x="100" y="80"/>
<text x="130" y="68" text-anchor="middle" class="lbl-italic">2R</text>
<use href="#gnd" x="100" y="80"/>
<!-- Horizontal R ladder: Nodes at x=160, 240, 320, 400 (y=80) -->
<use href="#res-h" x="160" y="80"/><text x="190" y="68" text-anchor="middle" class="lbl-italic">R</text>
<use href="#res-h" x="240" y="80"/><text x="270" y="68" text-anchor="middle" class="lbl-italic">R</text>
<use href="#res-h" x="320" y="80"/><text x="350" y="68" text-anchor="middle" class="lbl-italic">R</text>
<line x1="220" y1="80" x2="240" y2="80" class="wire"/>
<line x1="300" y1="80" x2="320" y2="80" class="wire"/>
<line x1="380" y1="80" x2="400" y2="80" class="wire"/>
<!-- +U_REF at Node 3 (rightmost, MSB side) -->
<line x1="400" y1="80" x2="430" y2="80" class="wire-red"/>
<use href="#term" x="430" y="80"/>
<text x="440" y="84" class="lbl-italic">+U<tspan class="sub" dy="3">REF</tspan></text>
<!-- Four vertical 2R legs + SPDT switches (S0..S3) -->
<circle cx="160" cy="80" r="2.6" class="dot"/><use href="#res-v" x="160" y="80"/><use href="#spdt-v" x="160" y="140"/>
<circle cx="240" cy="80" r="2.6" class="dot"/><use href="#res-v" x="240" y="80"/><use href="#spdt-v" x="240" y="140"/>
<circle cx="320" cy="80" r="2.6" class="dot"/><use href="#res-v" x="320" y="80"/><use href="#spdt-v" x="320" y="140"/>
<circle cx="400" cy="80" r="2.6" class="dot"/><use href="#res-v" x="400" y="80"/><use href="#spdt-v" x="400" y="140"/>
<!-- Left throws -> Virtual-GND bus (y=210) -> Op-Amp (−) at (470,210) -->
<line x1="140" y1="190" x2="140" y2="210" class="wire-blue"/>
<line x1="220" y1="190" x2="220" y2="210" class="wire-blue"/><circle cx="220" cy="210" r="2.6" class="dot-blue"/>
<line x1="300" y1="190" x2="300" y2="210" class="wire-blue"/><circle cx="300" cy="210" r="2.6" class="dot-blue"/>
<line x1="380" y1="190" x2="380" y2="210" class="wire-blue"/><circle cx="380" cy="210" r="2.6" class="dot-blue"/>
<line x1="140" y1="210" x2="470" y2="210" class="wire-blue"/>
<!-- Right throws -> GND rail (y=240) -->
<line x1="180" y1="190" x2="180" y2="240" class="wire"/>
<line x1="260" y1="190" x2="260" y2="240" class="wire"/><circle cx="260" cy="240" r="2.6" class="dot"/>
<line x1="340" y1="190" x2="340" y2="240" class="wire"/><circle cx="340" cy="240" r="2.6" class="dot"/>
<line x1="420" y1="190" x2="420" y2="240" class="wire"/>
<line x1="180" y1="240" x2="420" y2="240" class="wire"/>
<use href="#gnd" x="300" y="240"/><circle cx="300" cy="240" r="2.6" class="dot"/>
<!-- Op-Amp centered at (470,230): − at (470,210), + at (470,250), Out at (570,230) -->
<use href="#opamp" x="470" y="230"/>
<line x1="470" y1="250" x2="450" y2="250" class="wire"/><use href="#gnd" x="450" y="250"/>
<circle cx="450" cy="210" r="2.6" class="dot-blue"/>
<polyline points="450,210 450,150 480,150" class="wire"/>
<use href="#res-h" x="480" y="150"/><text x="510" y="138" text-anchor="middle" class="lbl-italic">R<tspan class="sub" dy="3">f</tspan></text>
<polyline points="540,150 580,150 580,230 570,230" class="wire"/>
<circle cx="580" cy="230" r="2.6" class="dot"/>
<line x1="580" y1="230" x2="610" y2="230" class="wire"/><use href="#term" x="610" y="230"/>
<text x="620" y="234" class="lbl-italic">u<tspan class="sub" dy="3">O</tspan></text>
```
