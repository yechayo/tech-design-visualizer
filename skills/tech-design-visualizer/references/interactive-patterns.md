# 交互停靠拍模式库（Interactive Stop Beats）

当演示需要同事亲手试一试（调阈值、点状态迁移、对比旁路差异、切换路由条件）时，在对应 Beat 设置 `interactive: true` 并实现 `buildInteractive(slot, ctx)`。

`slot` 位于响应式浮层内，自动适配桌面端和手机端，直接使用主题 CSS 变量（`var(--surface-solid)`、`var(--surface-2)`、`var(--border)`、`var(--ink)`、`var(--dim)`、`var(--accent)`、`var(--danger)`、`var(--success)`、`var(--amber)`、`var(--font-mono)`）。

---

## 1. 双路径对比触发器 + 实时状态表（旁路 Bug / 一致性）

```javascript
buildInteractive(slot) {
  slot.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
      <strong style="font-size:17px;">实时链路沙盒：对比正常与旁路调用</strong>
      <div style="display:flex;gap:8px;">
        <button class="tdv-btn primary" id="sim-ok">▶ 触发常规链路</button>
        <button class="tdv-btn" id="sim-bad" style="border-color:var(--danger);color:var(--danger);">⚠ 触发旁路直连</button>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;">
      <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:14px;">
        <div style="font-size:12px;color:var(--dim);margin-bottom:6px;font-family:var(--font-mono);">EXECUTION TRACE</div>
        <div id="sim-trace" style="font-size:13.5px;line-height:1.6;">点击上方按钮运行模拟请求…</div>
      </div>
      <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:14px;">
        <div style="font-size:12px;color:var(--dim);margin-bottom:6px;font-family:var(--font-mono);">AUDIT LOG TABLE</div>
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;font-family:var(--font-mono);">
          <thead><tr style="border-bottom:1px solid var(--border);color:var(--dim);text-align:left;"><th style="padding:5px;">Req</th><th style="padding:5px;">Path</th><th style="padding:5px;">Logged</th></tr></thead>
          <tbody id="sim-rows"></tbody>
        </table>
      </div>
    </div>`;
  let seq = 0;
  const rows = slot.querySelector("#sim-rows");
  const trace = slot.querySelector("#sim-trace");
  const add = (ok) => {
    seq += 1;
    trace.innerHTML = ok
      ? `Req #${seq}：Client → <b>Gateway</b>（写入审计）→ Service ✓`
      : `Req #${seq}：Client → <b style="color:var(--danger)">直连 Service（绕过 Gateway）</b> → 日志缺失 ✗`;
    const tr = document.createElement("tr");
    tr.style.borderBottom = "1px solid var(--border)";
    tr.innerHTML = `<td style="padding:5px;">#${seq}</td><td style="padding:5px;">${ok ? "Gateway" : "Direct"}</td><td style="padding:5px;color:${ok ? "var(--success)" : "var(--danger)"};font-weight:700;">${ok ? "✓ YES" : "✗ MISSING"}</td>`;
    rows.prepend(tr);
  };
  slot.querySelector("#sim-ok").addEventListener("click", () => add(true));
  slot.querySelector("#sim-bad").addEventListener("click", () => add(false));
}
```

---

## 2. What-If 参数调优实验室（限流 / 退避 / 队列背压）

渲染 1–2 个 `<input type="range">` 滑块 + 实时状态指示器（绿/黄/红进度条与关键指标数值），拖动时即时重算是否过载、丢弃率或排队延迟。

---

## 3. 交互状态机（熔断器 / 订单生命周期 / 分布式锁）

渲染水平排列的状态胶囊（如 `Closed → Open → Half-Open`）与事件触发按钮（`Fail ×3`、`Cooldown`、`Probe OK`），点击按钮实时切换高亮状态环并记录最近 3 条迁移历史。

---

## 4. 条件分支切换器（复杂 if/else 路由 / 降级链）

顶部放 2–4 个条件开关胶囊，下方渲染所有分支卡片；当前命中路径边框高亮（`var(--accent)`，`opacity: 1`），未命中分支压暗至 `opacity: 0.28`。
