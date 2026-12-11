<div align="center">

# tech-design-visualizer

**把口述脑暴（"心流"）变成同事打开即懂的电影级单文件 HTML 动画演示。**<br>
AI Agent Skill（支持 Claude Code / Antigravity 等）：心流提炼确认 → 叙事母版 × 8 套纯代码工程风格 → `seek(t)` 纯函数时间轴 → 零依赖单文件 HTML → Playwright 视觉验片。

[![License: MIT](https://img.shields.io/badge/License-MIT-2563eb.svg)](LICENSE)
[![Output: Single HTML](https://img.shields.io/badge/Output-Single%20HTML-059669.svg)](examples/gateway-bypass/demo.html)
[![Styles: 8 Pure-Code](https://img.shields.io/badge/Styles-8%20Pure--Code-f97316.svg)](#8-套纯代码工程风格)

<img src="docs/demo-contact-sheet.png" width="840" alt="Gateway Bypass Demo Contact Sheet">

<sub>↑ 示例《为什么一半请求没有审计日志？》Playwright 自动化视觉验片接触表（蓝图专利图风格 · 含交互停靠沙盒）。源码见 <a href="examples/gateway-bypass/scene.js">scene.js</a>，双击即播成品见 <a href="examples/gateway-bypass/demo.html">demo.html</a>。</sub>

</div>

---

## 为什么做这个 Skill？

把一段语音转文字的系统架构想法、故障排查过程或 RFC 权衡讲给同事听时，常见两个极端：
- **纯文字 / 静态图**：信息密度太高、缺少因果节奏，同事看不下去。
- **重视频工作流**：配音、剪辑、录屏、转码链路太重，改一个字段就要重渲几分钟，而且无法在关键步骤点开交互试一试。

`tech-design-visualizer` 专注于 **纯 HTML 动画演示**：
1. **零外部依赖、双击即播**：无 CDN、无本地服务器、无需录制 MP4，生成的单个 `.html` 文件发微信/飞书或本地双击即可丝滑播放。
2. **纯函数时间轴 `seek(t)`**：`build()` 只建一次 DOM/SVG/Canvas，`render(t)` 按绝对秒数确定性计算每一帧。原生支持 **60fps 播放、任意拖拽进度条、章节点跳拍、倍速、空格暂停、←/→ 重放**，永不状态漂移。
3. **引擎级强制 One-Spot Tell-Then-Show**：绝不左右分栏让观众一边读长文一边看动画——Tell 阶段底层画布柔焦，居中浮出 1–2 句引导卡；Show 阶段引导卡退场，原地展开高对比动效与 ≤8 字就地标签。
4. **播放 + 交互停靠拍双模式**：默认像短片一样连贯自动播完；任意一拍可标记为 `interactive: true`，播到该处自动暂停并浮出交互沙盒（如正常/旁路触发器、What-If 滑块、状态机按钮），同事体验完按「继续播放」无缝续播。
5. **Playwright 自动化接触表验片**：交付前自动用无头浏览器驱动 `window.__stage.seek(t)` 抓取桌面（1440×900）与移动（390×844）关键帧拼图，并检测 JS 报错与 DOM 越界。

---

## 4 阶段标准流水线

| 阶段 | 做什么 | 核心产物 / 卡点 |
| :--- | :--- | :--- |
| **Stage 1 · 心流提炼与确认门** | 从杂乱脑暴中抽离核心矛盾、组件角色、流转步骤、**事实与示意边界**、待确认假设，并自动跑 `recommend_style.py` 推荐风格与母版 | 15 秒可读确认单（**必须等用户确认再动工**） |
| **Stage 2 · 导演分镜与风格锁定** | 选定 4 套技术评审母版之一 + 8 套纯代码工程风格之一，按 Tell-Then-Show 规划 5–8 个 Beat 与王炸镜头 | 分镜节拍表 + 风格红线锁定 |
| **Stage 3 · 编写 `scene.js` 并打包** | 调用 20 个 `TDV.kit` 纯函数原语编写 120–260 行声明式 `scene.js`，由 `build_html.py` 打包内联成单文件 HTML | 零依赖单文件 `<name>.html` |
| **Stage 4 · 自动化视觉验片** | 运行 `verify_html.py` 生成桌面 + 移动端接触表，人工/Agent 亲眼核验无报错、无重叠、无裁切后交付 | `qa_desktop.png` / `qa_mobile.png` |

---

## 4 套技术评审叙事母版

| 母版 | 适用场景 | 叙事弧线 |
| :--- | :--- | :--- |
| **A · 故障破案 / 痛点原理** | 线上 Bug 复盘、旁路绕过、延迟飙升、数据丢失 | 异常冷开场 → 正常基准 → 主道具触发异常 → 现场证据特写王炸 → 量化影响 → 解法闭环 |
| **B · 方案选型 / 两难 RFC** | 方案 A vs B 选型、架构权衡、降本增效对比 | 线上两难抛问 → 方案 A 推演暴露代价 → 方案 B 演化 → 极端场景反转 → 指标对照 → 选型决策 |
| **C · 架构演进 / 全链路总览** | 新系统宣讲、多跳调用链、多阶段迁移、分层架构 | 反直觉钩子 → 延迟揭题 → 发光主线逐点点亮 → 核心层剖面王炸 → 高并发/容错 → 全景回环 |
| **D · 机制解构 / 交互实验** | 限流、退避、熔断状态机、背压队列、路由规则 | 抛出机制问题 → 建立直觉模型 → 临界破坏 → 形变修复 → **交互停靠沙盒实验室** → 结论速记 |

---

## 8 套纯代码工程风格

全部 100% 纯代码实现（0 生图、0 外部字体强依赖），每套均在 `styles/<key>/STYLE.md` 定义了材质、色板、动效语法与审美红线：

| Key | 风格 | 明暗 | 最适合的场景 |
| :--- | :--- | :--- | :--- |
| `blueprint` | [蓝图专利图](skills/tech-design-visualizer/styles/blueprint/STYLE.md) | 深色 | 系统架构、API 调用链、后端工程评审 |
| `darkmath` | [深色数学](skills/tech-design-visualizer/styles/darkmath/STYLE.md) | 深色 | 算法原理、并发一致性、限流退避、性能公式 |
| `isometric` | [等轴测剖面](skills/tech-design-visualizer/styles/isometric/STYLE.md) | 浅色 | 分层架构、网关/内核/存储栈透视 |
| `investigation` | [视觉调查](skills/tech-design-visualizer/styles/investigation/STYLE.md) | 深色 | 线上故障复盘、抓包取证、Payload 变更、旁路 Bug |
| `keynote` | [发布会极简](skills/tech-design-visualizer/styles/keynote/STYLE.md) | 深色 | 压测结果、核心指标对比、高管/跨团队汇报 |
| `metro` | [地铁线路图](skills/tech-design-visualizer/styles/metro/STYLE.md) | 浅色 | 状态机生命周期、路由降级分支、CI/CD 工作流 |
| `chalk` | [粉笔黑板](skills/tech-design-visualizer/styles/chalk/STYLE.md) | 深色 | 跨团队机制科普、白板推演、新人培训 |
| `editorial` | [杂志编辑](skills/tech-design-visualizer/styles/editorial/STYLE.md) | 浅色 | RFC 评审、产品与技术对齐、跨团队决策简报 |

---

## 安装

### 1. 安装 Skill

```bash
git clone https://github.com/yechayo/tech-design-visualizer.git
mkdir -p ~/.claude/skills
cp -R tech-design-visualizer/skills/tech-design-visualizer ~/.claude/skills/
```

如果使用 **Antigravity**，可顺手软链接到全局配置目录：

```bash
mkdir -p ~/.gemini/config/skills
ln -sfn ~/.claude/skills/tech-design-visualizer ~/.gemini/config/skills/tech-design-visualizer
```

### 2. （可选，强烈推荐）开启 Playwright 视觉验片

打包脚本 `build_html.py` 与风格推荐脚本 `recommend_style.py` 仅依赖系统 `python3`（无第三方依赖）。
如果希望 Stage 4 自动渲染桌面 + 移动端接触表进行视觉质检，可配置轻量 Python 虚拟环境：

```bash
python3 -m venv ~/.venvs/cine
~/.venvs/cine/bin/pip install pillow playwright
~/.venvs/cine/bin/python -m playwright install chromium-headless-shell
```

`verify_html.py` 会自动探测 `$CINE_PY` 或 `~/.venvs/cine/bin/python`；未安装时会自动降级为静态校验。

---

## 快速开始

安装后，直接把你的语音转文字或架构想法丢给 Agent：

> 「帮我理清并可视化一下这个问题：我们所有外部请求都走 API Gateway 记审计日志，但最近发现一半转账记录查不到审计日志，查下来是内部 Batch Worker 重试降级时走了内网直连端口绕过了网关……」

Agent 会先输出 15 秒可读的结构化摘要 + 风格推荐等你确认，确认后自动编写 `scene.js`、打包单文件 HTML 并完成 Playwright 视觉验片。

### 手动调用工具链示例

```bash
# 1. 按主题推荐 Top 3 工程风格
python3 skills/tech-design-visualizer/scripts/recommend_style.py "为什么一半请求绕过了网关审计日志"

# 2. 把声明式 scene.js 打包为零依赖单文件 HTML
python3 skills/tech-design-visualizer/scripts/build_html.py examples/gateway-bypass/scene.js examples/gateway-bypass/demo.html

# 3. 跑 Playwright 接触表视觉验片（桌面 + 移动）
python3 skills/tech-design-visualizer/scripts/verify_html.py examples/gateway-bypass/demo.html --out-dir /tmp/tdv_qa
```

---

## 目录结构

```text
.
├── README.md
├── LICENSE
├── docs/
│   └── demo-contact-sheet.png          # 视觉验片示例图
├── examples/
│   └── gateway-bypass/
│       ├── scene.js                    # 声明式导演脚本示例（约 170 行）
│       └── demo.html                   # 打包后的零依赖单文件 HTML（约 93 KB）
└── skills/
    └── tech-design-visualizer/
        ├── SKILL.md                    # 主控流程与铁律
        ├── references/                 # 4 套母版、精品规则、Kit API 速查、交互模式
        ├── styles/                     # catalog.json + 8 套纯代码 STYLE.md
        ├── runtime/                    # shell.html + themes.js + stage-player.js + tech-kit.js
        └── scripts/                    # recommend_style.py / build_html.py / verify_html.py
```

---

## 致谢与许可

* 架构理念（`seek(t)` 纯函数时间轴、纯代码风格语法、`STYLE.md` 红线约束、接触表自动化验片）受开源项目 [andyhuo520/vibe-knowledge](https://github.com/andyhuo520/vibe-knowledge)（MIT License）启发，并针对纯 HTML 技术设计评审场景做了轻量化重构与工程组件扩展。
* 本项目基于 [MIT License](LICENSE) 开源。
