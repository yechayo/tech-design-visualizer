# Runtime & `tech-kit.js` 速查手册

Agent 编写 `scene.js` 时只通过全局对象 `TDV` 调用引擎与组件，最后由 `scripts/build_html.py` 打包为零依赖单文件 HTML。逻辑坐标系固定为 **`1600 × 900`**。

---

## 1. `scene.js` 标准结构

```javascript
(function () {
  const { mount, kit, util } = window.TDV;
  const { clamp, lerp, inv, eOutCubic, eInOutCubic, el, css } = util;

  mount({
    meta: { title: "演示标题", en: "SHORT SUBTITLE" },
    theme: "blueprint", // blueprint | darkmath | isometric | investigation | keynote | metro | chalk | editorial
    autoplay: true,

    // 可选：跨多拍持久存在的图层（用于贯穿主道具、连续相机运镜、Element-Carried Transition）
    persistent: [
      {
        build(root, ctx) { /* 返回 state 对象 */ },
        render(absT, activeBeat, ctx, state) { /* 按 absT 纯函数更新 */ }
      }
    ],

    // 可选：全局底部证据脚注（y=846）
    globalOverlay(root, ctx) {
      const f = kit.foot(root, { theme: ctx.theme });
      return {
        render(absT, activeBeat, ctx) {
          kit.foots(f, absT, [
            [ctx.showTime("B02"), ctx.beatTime("B03"), "基准路径：来自用户架构说明"],
            [ctx.showTime("B04"), ctx.duration, "注：耗时为示意值，用于演示瓶颈机制"]
          ]);
        }
      };
    },

    // 核心节拍表：只需写 dur / tell.dur，引擎自动计算每拍起止时间
    beats: [
      {
        id: "B01",
        label: "冷开场钩子",
        dur: 3.6,
        build(root, ctx) {
          return { q: kit.ask(root, { tag: "线上疑云", question: "为什么一半请求没有审计日志？", theme: ctx.theme }) };
        },
        render(showT, showU, absT, ctx, st) {
          st.q.update(showT, 0, 3.4);
        }
      },
      {
        id: "B02",
        label: "正常调用链",
        tell: { tag: "01 · 基准", title: "正常请求必须先经过网关校验", body: "所有流量进入 App Gateway 后记录审计日志再转发。", dur: 2.8 },
        showDur: 4.0,
        showBehindTell: true, // Tell 期间画布柔焦隐约可见（默认 false）
        build(root, ctx) { /* 建 DOM */ },
        render(showT, showU, absT, ctx, st) { /* showT 从 0 到 showDur */ }
      },
      {
        id: "B05",
        label: "交互验证沙盒",
        tell: { tag: "互动验证", title: "亲手切换路由，观察日志表差异", dur: 2.4 },
        showDur: 2.0,
        interactive: true, // 播到 stopAt 自动暂停，展示 buildInteractive 内容
        stopAt: 3.2,       // 相对本拍起点（含 tellDur），默认拍尾前 0.15s
        build(root, ctx) { /* 背景展示 */ },
        render(showT, showU, absT, ctx, st) {},
        buildInteractive(slot, ctx) { /* 往响应式 DOM slot 里挂按钮/滑块/状态表 */ }
      }
    ]
  });
})();
```

---

## 2. `TDV.kit` 纯函数组件速查（坐标系 `1600×900`）

所有组件接收 `{ theme: ctx.theme }` 自动继承当前 8 套风格配色与字体：

| 组件 | 创建参数要点 | 每帧调用方式 |
| :--- | :--- | :--- |
| `ask` | `{ tag, question, sub, y=310, size=64, theme }` | `.update(t, at=0, out=null)` |
| `titleCard` | `{ eyebrow, title, sub, theme }` | `.update(t, at=0, out=null)` |
| `chapter` | `{ n, cn, en, x=76, y=52, theme }` | `.update(t, at=0, out=null)` |
| `keyword` | `(parent, text, { x=800, y=360, size=96, color, sub, gradient, glow, theme })` | `.update(t, at=0, out=null, { scale, blur, dy })` |
| `stamp` | `(parent, text, { x=800, y=390, size=84, color, rot=-7, theme })` | `.update(t, at=0, out=null)` |
| `counter` | `{ x=800, y=350, size=128, label, prefix, suffix, decimals=0, exactSteps=false, theme }` | `.update(t, [[t0,v0],[t1,v1]], { out })` |
| `foot` / `foots` | `foot(root, { y=846, theme })` | `foots(f, absT, [[t0,t1,"文本"], ...])` |
| `choice` | `(parent, [["方案 A","副文"],["方案 B","副文"]], { y=520, w=360, gap=56, onPick, theme })` | `.update(t, at=0, { pick, pickAt, out })` |
| `trail` | `{ pts: [[x,y],...], labels: [...], color, width=5, theme }` | `.update(t, t0, t1)` |
| `cutaway` | `{ x, y, w, h, lines:[{d,color,width,dash}], blocks:[{x,y,w,h,fill,stroke}], labels:[[txt,x,y,col]], theme }` | `.update(t, at=0, out=null)` |
| `tokens` | `{ x, y, n, cols=8, size=64, gap=16, fill, border, stagger=0.25, theme }` | `.update(t, at=0, meltAt=null, keep=n, out=null)` |
| `marker` | `{ x, y, w, h, color="rgba(255,214,0,0.48)", skew=-6 }` | `.update(t, at=0, dur=0.35, out=null)` |
| `ring` | `{ cx, cy, rx, ry, color="#FF3B30", width=5, seed=3 }` | `.update(t, at=0, dur=0.5, out=null)` |
| `focus` | 直接传容器 DOM | `kit.focus(box, t, [[t0,{x,y,s}], [t1,{x,y,s}]])` |
| `bars` | `{ x, y, w, h, values:[...], labels:[...], colors:[...], fmt, max, theme }` | `.update(t, t0, t1, { hl=-1, out=null })` |
| `spread` | `{ cx=800, cy=450, n=140, area:[x0,y0,x1,y1], color, r=4.5, theme }` | `.update(t, t0, t1, { back=0, alpha=1 })` |
| `flowGraph` | `{ nodes:[{id,label,badge,x,y,w,h}], edges:[{id,from,to,kind,label,curveX,curveY}], theme }` | `.update({ nodes:{id:{state,tag,opacity,scale}}, edges:{id:{draw,packet,showLabel,baseOpacity}} })` |
| `waterfall` | `{ x, y, w, rowH=58, gap=18, totalMs, rows:[{label,startMs,durMs,critical,note,color}], theme }` | `.update(t, t0, t1, { out })` |
| `codeEvidence` | `{ x, y, w, title, lines:[string \| {text,kind:"normal"\|"add"\|"del"\|"warn"}], paper=false, theme }` | `.update(t, at=0, { stagger=0.08, hl:[行号], out })` |
| `isoStack` | `{ cx=800, baseY=690, layerW=340, layerH=110, depth=32, gap=74, layers:[{label,sub}], theme }` | `.update(t, at=0, { active=-1, danger=-1 })` |

---

## 3. `TDV.util` 常用函数

- `clamp(x, a=0, b=1)`、`lerp(a, b, k)`、`inv(t, a, b)`（将 `t ∈ [a, b]` 映射到 `0..1`）
- 缓动：`eOutCubic(k)`、`eInCubic(k)`、`eInOutCubic(k)`、`eOutQuint(k)`、`spring(dt, freq, damp)`
- 伪随机：`rng(seed)`（确保每次 `seek(t)` 结果完全一致，禁止在 `render` 中调用 `Math.random()`）
- DOM：`el(parent, cls, style, html)`、`css(node, props)`、`svgEl(tag, attrs, parent)`
