# Characteristic Curves & Bode Plots (特性曲线与波特图)

## 1. Characteristic Curves (伏安特性 / 传输特性 / 迟滞回线)
Keep the three shapes strictly distinct:
1. **Output / V-I Characteristics**: Smooth rise from origin, then saturating flat (with dashed Q-point projections to both axes).
2. **Inverter VTC**: Monotonically decreasing (`V_OH` flat → steep transition through `V_M` → `V_OL` flat).
3. **Schmitt Trigger Hysteresis**: **Crisp vertical jumps** at `U_T+` and `U_T−`; offset the `V_OH` and `V_OL` horizontal segments by `6px` so the two directional arrows remain legible.
   - **Non-inverting Schmitt**: jumps **UP** at `U_T+` (rightward) and **DOWN** at `U_T−` (leftward) — counter-clockwise loop.
   - **Inverting Schmitt**: jumps **DOWN** at `U_T+` (rightward) and **UP** at `U_T−` (leftward) — clockwise loop.

```xml
<!-- ① Output Characteristics (origin at 80,220) -->
<line x1="70" y1="220" x2="340" y2="220" class="wire" marker-end="url(#arrow)"/>
<line x1="80" y1="230" x2="80" y2="40" class="wire" marker-end="url(#arrow)"/>
<text x="68" y="234" class="lbl-italic">O</text>
<text x="348" y="224" class="lbl-italic">u<tspan class="sub" dy="3">CE</tspan></text>
<text x="72" y="34" class="lbl-italic">i<tspan class="sub" dy="3">C</tspan></text>
<path d="M80,220 C105,215 110,145 140,140 L310,132" class="wire-blue"/>
<circle cx="210" cy="137" r="3" class="dot"/>
<line x1="210" y1="137" x2="210" y2="220" class="guide"/>
<line x1="80" y1="137" x2="210" y2="137" class="guide"/>
<text x="218" y="130" class="lbl-italic">Q</text>

```

**② Schmitt hysteresis must be its own figure** — sharing ①'s axes makes the two curves overlap into an unreadable tangle. Give it dedicated axes and a closed loop:

```xml
<!-- ② Non-inverting Schmitt hysteresis — own axes, closed loop -->
<line x1="70" y1="220" x2="250" y2="220" class="wire" marker-end="url(#arrow)"/>
<line x1="80" y1="230" x2="80" y2="40" class="wire" marker-end="url(#arrow)"/>
<text x="66" y="234" class="lbl-italic">O</text>
<text x="258" y="224" class="lbl-italic">u<tspan class="sub" dy="3">I</tspan></text>
<text x="70" y="34" class="lbl-italic">u<tspan class="sub" dy="3">O</tspan></text>
<polyline points="80,200 210,200 210,90 130,90 130,200 80,200" class="wire-blue" fill="none"/>
<line x1="130" y1="200" x2="130" y2="220" class="guide"/>
<line x1="210" y1="200" x2="210" y2="220" class="guide"/>
<text x="130" y="234" text-anchor="middle" class="lbl-italic">U<tspan class="sub" dy="3">T−</tspan></text>
<text x="210" y="234" text-anchor="middle" class="lbl-italic">U<tspan class="sub" dy="3">T+</tspan></text>
<text x="74" y="94" text-anchor="end" class="lbl-italic">U<tspan class="sub" dy="3">OH</tspan></text>
<text x="74" y="204" text-anchor="end" class="lbl-italic">U<tspan class="sub" dy="3">OL</tspan></text>
```

## 2. Bode Plots (波特图 · 严格刻度换算)
Always compute coordinates from these exact formulas so slopes are true to scale:
- **Frequency axis**: `1 decade = 100px` → `x(f) = x_0 + 100 * log10(f / f_min)`.
- **Magnitude axis**: `20 dB = 30px` → `y(dB) = y_0dB - 1.5 * dB` (`-20 dB/dec` drops `30px` per `100px`; `-40 dB/dec` drops `60px` per `100px`).
- **Phase axis**: `45° = 24px` → `y(deg) = y_0deg - (24/45) * deg`.
- Mark every corner frequency (`f_H`, `f_L`) with a `.guide` dashed drop-line to the axis and label `-3 dB`.

```xml
<!-- Magnitude: 0dB at y=160, 20dB at y=130, 40dB at y=100; decades x=90,190,290,390,490 -->
<line x1="80" y1="160" x2="520" y2="160" class="wire" marker-end="url(#arrow)"/>
<line x1="90" y1="185" x2="90" y2="45" class="wire" marker-end="url(#arrow)"/>
<polyline points="90,100 290,100 490,160" class="wire-blue"/>
<path d="M250,100 Q290,102 325,112" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4 2" fill="none"/>
<line x1="290" y1="100" x2="290" y2="160" class="guide"/>
<text x="294" y="94" class="lbl-sub" style="fill:#dc2626;">f<tspan class="sub" dy="3">H</tspan></text>
<text x="294" y="150" class="lbl-sub" style="fill:#dc2626;">−3 dB</text>
<text x="395" y="118" class="lbl-sub" style="fill:#2563eb;font-weight:700;">−20 dB/dec</text>
```
