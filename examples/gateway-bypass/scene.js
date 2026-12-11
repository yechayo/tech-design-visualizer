(function () {
  const { mount, kit, util } = window.TDV;
  const { clamp, inv, eOutCubic, el, css } = util;

  mount({
    meta: { title: "为什么一半请求没有审计日志？", en: "GATEWAY BYPASS AUDIT" },
    theme: "blueprint",
    autoplay: true,

    globalOverlay(root, ctx) {
      const f = kit.foot(root, { theme: ctx.theme });
      return {
        render(absT) {
          kit.foots(f, absT, [
            [ctx.showTime("B02"), ctx.beatTime("B04"), "链路拓扑来自系统设计评审 · 正常路径必经 API Gateway"],
            [ctx.showTime("B04"), ctx.beatTime("B05"), "现场日志样本（示意脱敏字段）"],
            [ctx.showTime("B05"), ctx.duration, "注：覆盖率 100% → 50% 为典型旁路故障示意"]
          ]);
        }
      };
    },

    beats: [
      {
        id: "B01",
        label: "冷开场钩子",
        dur: 3.4,
        build(root, ctx) {
          return {
            q: kit.ask(root, {
              tag: "PRODUCTION INCIDENT",
              question: "为什么 50% 的核心调用<br>在审计表里查无此单？",
              sub: "所有接口都接了统一网关，问题出在哪一步？",
              theme: ctx.theme
            })
          };
        },
        render(showT, showU, absT, ctx, st) {
          st.q.update(showT, 0, 3.2);
        }
      },
      {
        id: "B02",
        label: "正常基准链路",
        tell: {
          tag: "01 · 预期链路",
          title: "常规调用必须经过 Gateway 写入审计",
          body: "Client 发起请求后先进入 API Gateway 鉴权落库，再转发至 Core Service。",
          dur: 2.6
        },
        showDur: 3.8,
        showBehindTell: true,
        build(root, ctx) {
          const ch = kit.chapter(root, { n: 1, cn: "基准链路", en: "EXPECTED PATH", theme: ctx.theme });
          const fg = kit.flowGraph(root, {
            theme: ctx.theme,
            nodes: [
              { id: "cli", badge: "CALLER", label: "Web / Mobile", x: 300, y: 450 },
              { id: "gw", badge: "AUDIT", label: "API Gateway", x: 800, y: 450 },
              { id: "svc", badge: "TARGET", label: "Core Service", x: 1300, y: 450 }
            ],
            edges: [
              { id: "e1", from: "cli", to: "gw", kind: "sync", label: "HTTPS + Token" },
              { id: "e2", from: "gw", to: "svc", kind: "success", label: "audit_id ✓" }
            ]
          });
          return { ch, fg };
        },
        render(showT, showU, absT, ctx, st) {
          st.ch.update(showT, 0);
          const p1 = inv(showT, 0.2, 1.5);
          const p2 = inv(showT, 1.6, 2.9);
          st.fg.update({
            nodes: {
              cli: { state: p1 < 1 ? "active" : "normal" },
              gw: { state: p1 >= 0.9 ? "success" : "dim", tag: p1 >= 0.95 ? "AUDIT ✓" : "" },
              svc: { state: p2 >= 0.9 ? "success" : "dim", tag: p2 >= 0.95 ? "200 OK" : "" }
            },
            edges: {
              e1: { draw: eOutCubic(p1), packet: p1 > 0 && p1 < 1 ? p1 : null, showLabel: p1 > 0.4 },
              e2: { draw: eOutCubic(p2), packet: p2 > 0 && p2 < 1 ? p2 : null, showLabel: p2 > 0.4 }
            }
          });
        }
      },
      {
        id: "B03",
        label: "旁路绕过发生",
        tell: {
          tag: "02 · 异常路径",
          title: "内部定时任务走了内网直连，直接绕开 Gateway",
          body: "同一套 Core Service 暴露了内网端口，SDK 降级重试时直连了后端。",
          dur: 2.8
        },
        showDur: 4.2,
        build(root, ctx) {
          const ch = kit.chapter(root, { n: 2, cn: "旁路暴露", en: "BYPASS DETECTED", theme: ctx.theme });
          const fg = kit.flowGraph(root, {
            theme: ctx.theme,
            nodes: [
              { id: "cli", badge: "INTERNAL", label: "Batch Worker", x: 300, y: 480 },
              { id: "gw", badge: "AUDIT", label: "API Gateway", x: 800, y: 480 },
              { id: "svc", badge: "TARGET", label: "Core Service", x: 1300, y: 480 }
            ],
            edges: [
              { id: "e1", from: "cli", to: "gw", kind: "sync", label: "常规入口" },
              { id: "bypass", from: "cli", to: "svc", kind: "bypass", label: "⚠️ 内网直连绕过", curveY: -220 }
            ]
          });
          const rg = kit.ring(root, { cx: 800, cy: 480, rx: 145, ry: 72, color: ctx.theme.danger, width: 5, seed: 5 });
          const stp = kit.stamp(root, "审计旁路", { x: 800, y: 615, size: 68, color: ctx.theme.danger, rot: -6, theme: ctx.theme });
          return { ch, fg, rg, stp };
        },
        render(showT, showU, absT, ctx, st) {
          st.ch.update(showT, 0);
          const pb = inv(showT, 0.3, 2.0);
          st.fg.update({
            nodes: {
              cli: { state: "error" },
              gw: { state: "dim", tag: "SKIPPED ✗" },
              svc: { state: pb > 0.9 ? "error" : "normal", tag: pb > 0.9 ? "NO AUDIT ID" : "" }
            },
            edges: {
              e1: { draw: 0, baseOpacity: 0.14, showLabel: false },
              bypass: { draw: eOutCubic(pb), packet: pb > 0 && pb < 1 ? pb : null, showLabel: pb > 0.35 }
            }
          });
          st.rg.update(showT, 1.9, 0.55);
          st.stp.update(showT, 2.45);
        }
      },
      {
        id: "B04",
        label: "现场抓包取证",
        tell: {
          tag: "03 · 证据特写",
          title: "对比两条请求的 Header，根因一目了然",
          body: "直连流量缺少 Gateway 注入的 x-audit-trace，却被后端默认放行。",
          dur: 2.6
        },
        showDur: 4.0,
        build(root, ctx) {
          const ch = kit.chapter(root, { n: 3, cn: "证据对照", en: "HEADER TRACE", theme: ctx.theme });
          const wrap = el(root, "tdv-abs", "left:0;top:0;width:1600px;height:900px;");
          const ev = kit.codeEvidence(wrap, {
            x: 240, y: 210, w: 1120,
            title: "POST /internal/v1/transfer · REQUEST HEADERS",
            theme: ctx.theme,
            lines: [
              { text: 'host: "core-svc.internal:8080"', kind: "normal" },
              { text: 'x-caller-app: "batch-worker"', kind: "normal" },
              { text: '- x-audit-trace: "aud_9f81c2..."  // MISSING!', kind: "del" },
              { text: '+ x-direct-bypass: "true"          // ACCEPTED BY DEFAULT', kind: "warn" },
              { text: 'status: 200 OK (0 audit rows written)', kind: "normal" }
            ]
          });
          const mk = kit.marker(wrap, { x: 266, y: 356, w: 720, h: 38, color: "rgba(255,107,91,0.32)" });
          return { ch, wrap, ev, mk };
        },
        render(showT, showU, absT, ctx, st) {
          st.ch.update(showT, 0);
          st.ev.update(showT, 0.1, { stagger: 0.12, hl: showT > 1.2 ? [2, 3] : [] });
          st.mk.update(showT, 1.4, 0.4);
          kit.focus(st.wrap, showT, [
            [0, { x: 800, y: 450, s: 1.0 }],
            [1.3, { x: 800, y: 450, s: 1.0 }],
            [2.4, { x: 740, y: 390, s: 1.18 }]
          ]);
        }
      },
      {
        id: "B05",
        label: "量化影响与互动验证",
        tell: {
          tag: "04 · 影响与沙盒",
          title: "审计覆盖率跌至 50%，下面可亲自触发对比",
          body: "强制 mTLS + 校验 x-audit-trace 签名后，直连旁路将被立即拦截。",
          dur: 2.6
        },
        showDur: 2.8,
        interactive: true,
        stopAt: 4.8,
        build(root, ctx) {
          const ch = kit.chapter(root, { n: 4, cn: "覆盖率对比", en: "IMPACT", theme: ctx.theme });
          const b = kit.bars(root, {
            x: 340, y: 230, w: 920, h: 430,
            values: [100, 50, 100],
            labels: ["设计预期", "旁路现状", "加固后"],
            colors: [ctx.theme.accent, ctx.theme.danger, ctx.theme.success],
            fmt: (v) => `${v}%`,
            max: 110,
            theme: ctx.theme
          });
          return { ch, b };
        },
        render(showT, showU, absT, ctx, st) {
          st.ch.update(showT, 0);
          st.b.update(showT, 0.1, 1.4, { hl: showT > 1.6 ? 1 : -1 });
        },
        buildInteractive(slot) {
          slot.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
              <strong style="font-size:17px;">互动沙盒：触发常规 vs 旁路调用</strong>
              <div style="display:flex;gap:8px;">
                <button class="tdv-btn primary" id="demo-ok">▶ 常规经网关</button>
                <button class="tdv-btn" id="demo-bad" style="border-color:var(--danger);color:var(--danger);">⚠ 内网直连旁路</button>
              </div>
            </div>
            <div id="demo-out" style="background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:14px;font-family:var(--font-mono);font-size:13px;line-height:1.6;">
              点击按钮测试审计写入状态…
            </div>`;
          const out = slot.querySelector("#demo-out");
          slot.querySelector("#demo-ok").addEventListener("click", () => {
            out.innerHTML = `<span style="color:var(--success);font-weight:700;">[PASS]</span> Gateway 注入 x-audit-trace → 审计落库成功 (100%)`;
          });
          slot.querySelector("#demo-bad").addEventListener("click", () => {
            out.innerHTML = `<span style="color:var(--danger);font-weight:700;">[BYPASS]</span> 绕过 Gateway 直连后端 → 缺少审计记录！加固后将返回 403 Forbidden`;
          });
        }
      }
    ]
  });
})();
