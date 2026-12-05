# analog-digital-circuit · 数模电教材级原理图生成管线

[English](README.md) | [简体中文](README.zh-CN.md)

用**手写 HTML + 内联 SVG (`<use>` 符号库)** 画教材级电路图，再用 headless 浏览器自动扩边渲染成 2× DPI、自动裁边的 PNG（可选同时导出独立 `.svg`），并内置 13 项几何规则自动检查（`lint.js`）。

- 不依赖 schemdraw / CircuiTikZ / matplotlib，没有自动布线器那种「线穿字、假总线、元件错位」
- 符号按 **童诗白《模电》** 和 **阎石《数电》** 的印刷规范画：矩形电阻、无圈三极管、运放三角、菱形受控源、变压器双芯条与同名端、三横线地、IC 框带低有效气泡与时钟三角
- 覆盖原理图、微变等效电路、特性曲线、波特图、卡诺图、时序波形、状态图

## 预览

| 模电 · 分压偏置共射放大器 | 模电 · 变压器反馈 LC 振荡器 |
|---|---|
| ![](examples/analog_ce_amp.png) | ![](examples/analog_transformer_osc.png) |

| 模电 · 4 位倒 T 形 R-2R DAC | 数电 · 74HC161 往返计数器 |
|---|---|
| ![](examples/analog_r2r_dac.png) | ![](examples/digital_161_counter.png) |

全部 74 个 `<use>` 符号引脚总览见 [examples/symbol_gallery.png](examples/symbol_gallery.png)。

## 依赖

| 依赖 | 用途 | 必需 |
|---|---|---|
| Python 3.8+ | 跑渲染脚本 | ✅ |
| Pillow (`pip install -r requirements.txt`) | 白底合成 + 自动裁边 | ✅ |
| Microsoft Edge / Google Chrome | headless 截图与 DOM/BBox 探测 | ✅ |

- 指定浏览器路径：设置环境变量 `CHROME_PATH`（指向 `msedge.exe` / `chrome`）。
- Linux 容器 / root 运行：设置 `ADC_NO_SANDBOX=1` 自动附带 `--no-sandbox`。

## 用法

```bash
# 安装依赖
pip install -r requirements.txt

# 基本用法（自动注入 symbols.svg、自动扩边防裁切、自动跑 lint）
python scripts/render_png.py examples/analog_ce_amp.html out/analog_ce_amp.png

# 同时输出独立矢量 SVG，且存在 WARN 时返回非零退出码
python scripts/render_png.py examples/analog_ce_amp.html out/analog_ce_amp.png --svg --strict

# 运行全套测试（校验符号库 + 对所有完整示例执行 --strict 渲染验收）
python -m unittest discover -s tests -v
```

## 三条硬规矩

1. **10px 网格**：引脚、IC 角、走线拐点落在 10 的倍数上（半步用 5）。
2. **只走正交线**：横平竖直；T 型接点**必须画点**（`r=2.6`），跨线交叉**不画点**。
3. **字体与低有效规范**：
   - 禁 `Consolas` / `Cascadia`（斜杠 `0` 会读成 `ø`）和 `Georgia`（老式下沉数字）。数字用 `Segoe UI` / `Microsoft YaHei`，斜体变量用 `Times New Roman`（`.lbl-italic` + `<tspan class="sub" dy="3">`）。
   - IC 低有效引脚采用**气泡优先**（框外 `r=3.5` 圆圈，框内写纯引脚名，不再叠上划线）。

## 关于 lint 的 WARN

`lint.js` 的规则（穿字 / 叠字 / 穿元件 / 绕远路 / 长飞线 / 多线交叉 / 缺接点 / 伪接点 / 悬空线 / 斜杠零）针对的是**完整电路原理图**。下列场景会出现良性 WARN，不是画错：

| 场景 | 报什么 | 怎么办 |
|---|---|---|
| 单独一个符号片段 | `dangling-end` | 忽略，或写完接线再跑 |
| 特性曲线 / 波特图坐标轴 | `junction-no-dot`（曲线与轴相交） | 忽略，曲线图不标结点 |
| 多边形顶点（整流桥、迟滞环） | `dot-not-junction` | 忽略，顶点是真实节点 |
| 卡诺图角标斜线等装饰线 | `dangling-end` | 加 `data-lint="skip"` 排除 |

`--strict`（有 WARN 即非零退出）只对**成品原理图**有意义，画曲线和拼片段时别开。

## 目录结构

```
analog-digital-circuit/
├── .github/workflows/ci.yml      # GitHub Actions 自动测试流
├── SKILL.md                      # AI Agent 技能主体与布局规范
├── README.md                     # 英文主文档
├── README.zh-CN.md               # 中文文档（本文件）
├── LICENSE                       # MIT 开源协议
├── pyproject.toml                # 项目元信息
├── requirements.txt              # Python 依赖
├── assets/
│   ├── base.css                  # 基础样式表
│   └── symbols.svg               # 74 个可复用 <use> 符号（render_png.py 自动注入）
├── references/
│   ├── symbols.md                # 基础模板与符号引脚坐标速查
│   ├── analog.md                 # 模电：微变等效、OCL/OTL、整流桥、555、4位 R-2R DAC
│   ├── digital.md                # 数电：10 款标准 IC 引脚表、卡诺图、波形、FSM
│   └── curves.md                 # 伏安/VTC/施密特迟滞曲线、波特图精确刻度公式
├── scripts/
│   ├── render_png.py             # 2x-DPI 渲染 + 自适应扩窗 + SVG 导出 + lint 调用
│   ├── lint.js                   # 自动检查穿线字/重叠字/缺接点/伪接点/悬空线/斜杠零
│   └── make_gallery.py           # 生成 examples/symbol_gallery.html
├── examples/
│   ├── analog_ce_amp.html/.png/.svg
│   ├── analog_r2r_dac.html/.png/.svg
│   ├── analog_transformer_osc.html/.png/.svg
│   ├── digital_161_counter.html/.png/.svg
│   └── symbol_gallery.html/.png/.svg
└── tests/
    └── test_pipeline.py          # 符号库完整性 + 全样例 --strict 端到端测试
```
