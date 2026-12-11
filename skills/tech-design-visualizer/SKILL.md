---
name: tech-design-visualizer
description: Turn unstructured stream-of-consciousness or voice-transcribed technical ideas into confirmed, cinema-grade single-file HTML animated explainers (pure-function seek(t) timeline, One-Spot Tell-Then-Show pacing, 8 pure-code engineering styles, optional interactive stop beats, and automated Playwright visual QA) for aligning with colleagues. Use when a user rambles or brain-dumps about system architecture, component data flows, API call chains, payloads, concurrency, performance bottlenecks, RFC trade-offs, or workflows and wants to clarify, confirm, and visualize their design as an animated HTML explainer (e.g., "帮我理清并可视化", "做个动画演示给同事看", "explain this architecture/flow visually").
---

# tech-design-visualizer · 纯 HTML 技术导演工作室

把杂乱、口语化或语音转文字的技术脑暴（"心流"），转化为**同事打开即懂、电影级动效质感、零外部依赖的单文件 HTML 动画演示**。

核心设计：**纯函数时间轴 `seek(t)`**（支持播放、暂停、拖拽、倍速、跳拍、永不漂移）× **引擎强制 One-Spot Tell-Then-Show**（视线只盯中心一点，绝不左右分栏抢注意力）× **4 套技术评审母版** × **8 套纯代码工程风格** × **Playwright 接触表视觉验片**。

---

## 4 阶段标准流水线

### Stage 1: 心流提炼 & 一站式确认门（强制卡点）

**不要跳过这一步直接写代码。** 口述脑暴常漏掉前置条件、混用组件名或隐含数据流向。

1. **解析脑暴**：提炼核心矛盾、参与组件及职责、关键流转/状态变化、真实数据/字段，以及最多 2–3 处需要确认的歧义假设。
2. **自动推荐风格**：运行风格推荐脚本获取与当前主题最契合的 3 套纯代码风格与推荐母版：
   ```bash
   python3 ~/.claude/skills/tech-design-visualizer/scripts/recommend_style.py "<主题与核心关键词>"
   ```
3. **输出 15 秒可读的结构化确认单**：
   - **核心目标 / 矛盾**：1–2 句话说清要解决什么问题或暴露什么坑。
   - **组件与角色**：简洁列表。
   - **流转 / 机制步骤**：编号步骤。
   - **事实与示意边界**：明确哪些数值/字段来自用户原话，哪些将在演示中标为「示意值」。
   - **待确认假设**：≤ 3 条。
   - **导演选型建议**：列出推荐母版（`A` 故障破案 / `B` 方案选型 / `C` 架构演进 / `D` 机制实验）+ Top 3 工程风格（首推标「推荐」）+ 是否需要「交互停靠拍」。
4. **等待用户确认**后再进入 Stage 2（除非用户明确要求跳过确认直接生成）。

---

### Stage 2: 导演分镜与风格锁定

确认后，按需只读本次需要的参考文档：
- 读 `references/templates.md`：按选定母版（`A`/`B`/`C`/`D`）规划 5–8 个 Beat（每拍写清 Tell 导语、Show 视觉动作、持续秒数、全片 1–2 个「王炸镜头」以及是否带交互停靠拍）。
- 读 `styles/<style_key>/STYLE.md`：严格遵守该风格的材质、配色逻辑、动效语法与**审美红线**。
- 读 `references/craft-rules.md`：落实 One-Spot、三层构图、没讲到不露面、字数预算（Show 标签 ≤8–10 字）、静止预算（≤3s）、证据诚实约束。

---

### Stage 3: 编写 `scene.js` 并打包单文件 HTML（唯一标准路径）

读 `references/kit-api.md`（若含交互停靠拍，再读 `references/interactive-patterns.md`）。

1. **编写声明式 `scene.js`**（约 120–260 行）：
   - 通过 `window.TDV.mount({ meta, theme, persistent, globalOverlay, beats })` 编排整部演示。
   - 优先复用 `TDV.kit` 纯函数原语（`ask`, `titleCard`, `chapter`, `keyword`, `stamp`, `counter`, `foot`, `choice`, `trail`, `cutaway`, `tokens`, `marker`, `ring`, `focus`, `bars`, `spread`, `flowGraph`, `waterfall`, `codeEvidence`, `isoStack`）。
   - 用 `persistent` 层承载贯穿全片的主道具或连续相机运镜；用 Beat 的 `tell` 字段交给引擎自动呈现 One-Spot 居中引导卡。
   - **铁律**：`render()` 内绝对禁止 `setTimeout` / `Math.random()` / 帧间可变状态，一切状态必须由 `showT` / `showU` / `absT` 确定计算。
2. **打包零依赖单文件 HTML**：
   ```bash
   python3 ~/.claude/skills/tech-design-visualizer/scripts/build_html.py <scene.js> <output.html>
   ```
   产物不依赖任何外部 CDN 或本地 HTTP 服务器，双击 `file://` 或发微信/飞书即可直接播放。

---

### Stage 4: 自动化视觉验片 & 交付

交付前**必须运行验片脚本**（自动优先使用 `$CINE_PY` / `~/.venvs/cine/bin/python` 里的 Playwright）：

```bash
python3 ~/.claude/skills/tech-design-visualizer/scripts/verify_html.py <output.html> --out-dir <qa_dir>
```

脚本会通过 `window.__stage.seek(t)` 精准跳到每个 Beat 的 Tell 帧与 Show 中途帧，分别在**桌面端（1440×900）**和**移动端（390×844）**生成接触表（`qa_desktop.png`、`qa_mobile.png`），同时检查 JS 控制台报错与元素越界。

1. **用 `read_file` 亲眼查看 `qa_desktop.png` 和 `qa_mobile.png`**。
2. 逐项核对：
   - **无 JS 报错、无文字溢出/裁切/互相压字**。
   - **One-Spot 达标**：Tell 居中清晰，Show 阶段引导卡完全退场、画面不杂乱。
   - **风格纯正**：符合 `STYLE.md` 的色板与红线。
   - **证据诚实**：所有非用户原话数字均标注「示意」。
3. 若发现穿帮、重叠或排版失衡，修改 `scene.js` → 重新 `build_html.py` → 重新 `verify_html.py` 直到干净通过，再交付最终 HTML 文件路径。

---

## 常见踩坑（Gotchas）

- **跳过 Stage 1 确认**：绝不在用户未确认核心心智模型前直接出成品。
- **在 Show 画面堆大段文字**：解说句全放进 Beat 的 `tell` 字段，Show 画面只留 ≤8–10 字标签和数值/代码证据。
- **把所有节点第一帧全铺出来**：利用 `flowGraph` 的 `opacity/state`、`trail`、`cutaway` 随 `showT` 逐拍显露，没讲到的不要抢镜。
- **混搭多种风格**：整部 HTML 锁定 1 套 `theme` 并通篇遵守其 `STYLE.md` 红线。
- **不看接触表直接交付**：静止代码看似正常，渲染后常出现长标签折行或越界，必须过 `verify_html.py`。
