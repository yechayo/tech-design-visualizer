/* tech-design-visualizer · tech-kit.js
 * Pure-function visual primitives for 1600x900 logical stage.
 * Adapted from vibe-knowledge/kit/know.js + engineering-specific visualizers (flowGraph, waterfall, codeEvidence, isoStack).
 * Rule: build once, update(t, ...) deterministically on every seek(t) without relying on previous frame state.
 */
(function (G) {
  const TDV = (G.TDV = G.TDV || {});
  const U = TDV.util;
  const { clamp, lerp, inv, eOutCubic, eInOutCubic, eOutQuint, spring, rng, el, css, svgEl } = U;

  const W = 1600;
  const H = 900;

  function fadeIO(t, a, b, fi = 0.35, fo = 0.3) {
    const fin = fi <= 0 ? (t >= a ? 1 : 0) : clamp((t - a) / fi);
    const fout = b == null ? 1 : (fo <= 0 ? (t < b ? 1 : 0) : 1 - clamp((t - (b - fo)) / fo));
    return fin * fout;
  }

  // ── 1. ask: Cold-open hook question / closing callback question ────────────
  function ask(parent, { tag = "", question = "", sub = "", y = null, size = 64, theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const box = el(
      parent,
      "tdv-abs",
      `left:0;top:0;width:1600px;height:900px;display:flex;flex-direction:column;align-items:center;justify-content:${y != null ? "flex-start" : "center"};${y != null ? `padding-top:${y}px;` : ""}padding-left:140px;padding-right:140px;gap:24px;text-align:center;pointer-events:none;`
    );
    const tg = tag
      ? el(box, "", `font-family:${th.fontMono};font-size:22px;font-weight:700;letter-spacing:6px;text-transform:uppercase;color:${th.accent};`, tag)
      : null;
    const qq = el(box, "", `font-family:${th.fontDisplay};font-size:${size}px;line-height:1.34;font-weight:900;color:${th.ink};max-width:1320px;`, question);
    const sb = sub
      ? el(box, "", `font-family:${th.fontBody};font-size:26px;line-height:1.55;color:${th.dim};max-width:1160px;margin-top:4px;`, sub)
      : null;
    return {
      box,
      update(t, at = 0, out = null) {
        const k = eOutCubic(clamp((t - at) / 0.45));
        const ko = out == null ? 0 : clamp((t - out) / 0.28);
        const a = k * (1 - ko);
        css(box, { opacity: a.toFixed(3), visibility: a > 0.005 ? "visible" : "hidden" });
        css(qq, { transform: `translateY(${((1 - k) * 26).toFixed(1)}px)`, filter: `blur(${((1 - k) * 6).toFixed(2)}px)` });
        if (tg) css(tg, { opacity: clamp((t - at - 0.12) / 0.35).toFixed(3) });
        if (sb) css(sb, { opacity: clamp((t - at - 0.35) / 0.4).toFixed(3) });
      }
    };
  }

  // ── 2. titleCard: Delayed title reveal with expanding accent rule ──────────
  function titleCard(parent, { eyebrow = "", title = "", sub = "", theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const box = el(
      parent,
      "tdv-abs",
      "left:0;top:0;width:1600px;height:900px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 140px;gap:22px;text-align:center;pointer-events:none;"
    );
    const eb = eyebrow
      ? el(box, "", `font-family:${th.fontMono};font-size:22px;font-weight:700;letter-spacing:8px;color:${th.dim};text-transform:uppercase;`, eyebrow)
      : null;
    const line = el(box, "", `width:200px;height:3px;background:${th.accent};transform-origin:50% 50%;`);
    const t1 = el(box, "", `font-family:${th.fontDisplay};font-size:80px;line-height:1.22;font-weight:900;color:${th.ink};letter-spacing:3px;max-width:1320px;`, title);
    const sb = sub
      ? el(box, "", `font-family:${th.fontBody};font-size:28px;color:${th.dim};line-height:1.5;max-width:1160px;`, sub)
      : null;
    return {
      box,
      update(t, at = 0, out = null) {
        const a = fadeIO(t, at, out, 0.38, 0.32);
        const k1 = eOutCubic(clamp((t - at - 0.08) / 0.55));
        const k2 = eOutCubic(clamp((t - at - 0.16) / 0.5));
        css(box, { opacity: a.toFixed(3), visibility: a > 0.005 ? "visible" : "hidden" });
        css(line, { transform: `scaleX(${k1.toFixed(3)})` });
        css(t1, { filter: `blur(${((1 - k2) * 8).toFixed(2)}px)`, transform: `scale(${(1 + (1 - k2) * 0.05).toFixed(4)})` });
        if (eb) css(eb, { opacity: clamp((t - at) / 0.35).toFixed(3) });
        if (sb) css(sb, { opacity: clamp((t - at - 0.35) / 0.4).toFixed(3) });
      }
    };
  }

  // ── 3. chapter: Top-left chapter badge ("01 · 根因追踪 ROOT CAUSE") ─────────
  function chapter(parent, { n = 1, cn = "", en = "", x = 76, y = 52, theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const c = el(parent, "tdv-abs", `left:${x}px;top:${y}px;white-space:nowrap;display:flex;align-items:baseline;gap:14px;pointer-events:none;z-index:12;`);
    el(c, "", `font-family:${th.fontMono};font-size:20px;font-weight:800;color:${th.accent};letter-spacing:3px;`, String(n).padStart(2, "0"));
    el(c, "", `font-family:${th.fontDisplay};font-size:24px;font-weight:800;color:${th.ink};letter-spacing:2px;`, cn);
    if (en) el(c, "", `font-family:${th.fontMono};font-size:15px;color:${th.dim};letter-spacing:3px;text-transform:uppercase;`, en);
    return {
      c,
      update(t, at = 0, out = null) {
        const a = fadeIO(t, at, out, 0.3, 0.25);
        const dx = (1 - eOutCubic(clamp((t - at) / 0.38))) * -18;
        css(c, { opacity: a.toFixed(3), visibility: a > 0.005 ? "visible" : "hidden", transform: `translateX(${dx.toFixed(1)}px)` });
      }
    };
  }

  // ── 4. keyword: High-impact short keyword (word budget <= 8-10 chars) ──────
  function keyword(parent, text, { x = 800, y = 360, size = 96, color, sub = "", subColor, align = "center", glow = "", gradient = "", theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const col = color || th.ink;
    const scol = subColor || th.dim;
    const pos = align === "center" ? `left:${x - 680}px;width:1360px;text-align:center;` : `left:${x}px;`;
    const gradCss = gradient ? `background:${gradient};-webkit-background-clip:text;-webkit-text-fill-color:transparent;` : `color:${col};`;
    const k = el(parent, "tdv-abs", `${pos}top:${y}px;font-family:${th.fontDisplay};font-size:${size}px;line-height:1.15;font-weight:900;white-space:nowrap;letter-spacing:${size > 72 ? 4 : 1.5}px;${gradCss}${glow ? `text-shadow:0 0 36px ${glow};` : ""}pointer-events:none;`, text);
    const s = sub
      ? el(parent, "tdv-abs", `${pos}top:${Math.round(y + size * 1.24)}px;font-family:${th.fontBody};font-size:${Math.max(20, Math.round(size * 0.28))}px;color:${scol};white-space:nowrap;letter-spacing:2px;pointer-events:none;`, sub)
      : null;
    return {
      k, s,
      update(t, at = 0, out = null, o = {}) {
        const { scale = 0.08, blur = 8, dy = 14 } = o;
        const kk = eOutCubic(clamp((t - at) / 0.35));
        const ko = out == null ? 0 : clamp((t - out) / 0.25);
        const a = kk * (1 - ko);
        css(k, {
          opacity: a.toFixed(3),
          visibility: a > 0.005 ? "visible" : "hidden",
          transform: `translateY(${((1 - kk) * dy).toFixed(1)}px) scale(${(1 + (1 - kk) * scale).toFixed(4)})`,
          filter: `blur(${((1 - kk) * blur + ko * 6).toFixed(2)}px)`
        });
        if (s) {
          const ks = eOutCubic(clamp((t - at - 0.2) / 0.35)) * (1 - ko);
          css(s, { opacity: ks.toFixed(3), visibility: ks > 0.005 ? "visible" : "hidden" });
        }
      }
    };
  }

  // ── 5. stamp: Impact verdict stamp (1.6x -> 1.0x snap) ─────────────────────
  function stamp(parent, text, { x = 800, y = 390, size = 84, color, rot = -7, theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const col = color || th.danger;
    const s = el(
      parent,
      "tdv-abs",
      `left:${x - 420}px;width:840px;top:${y}px;text-align:center;font-family:${th.fontDisplay};font-size:${size}px;font-weight:900;color:${col};letter-spacing:8px;pointer-events:none;z-index:15;`,
      `<span style="display:inline-block;border:5px solid ${col};border-radius:10px;padding:6px 24px;transform:rotate(${rot}deg);background:${th.light ? "rgba(255,255,255,0.82)" : "rgba(0,0,0,0.42)"};">${text}</span>`
    );
    return {
      s,
      update(t, at = 0, out = null) {
        const dt = t - at;
        const a = clamp(dt / 0.07) * (out == null ? 1 : 1 - clamp((t - out) / 0.25));
        const sc = dt < 0 ? 1.6 : lerp(1.6, 1, eOutCubic(clamp(dt / 0.18)));
        css(s, { opacity: a.toFixed(3), visibility: a > 0.005 ? "visible" : "hidden", transform: `scale(${sc.toFixed(3)})` });
      }
    };
  }

  // ── 6. counter: Eased or exact-step numeric readout ────────────────────────
  function counter(parent, { x = 800, y = 350, size = 128, label = "", prefix = "", suffix = "", color, labelColor, align = "center", decimals = 0, exactSteps = false, theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const col = color || th.accent;
    const lcol = labelColor || th.dim;
    const pos = align === "center" ? `left:${x - 560}px;width:1120px;text-align:center;` : `left:${x}px;`;
    const lab = label
      ? el(parent, "tdv-abs", `${pos}top:${y - 44}px;font-family:${th.fontBody};font-size:26px;font-weight:700;color:${lcol};letter-spacing:3px;pointer-events:none;`, label)
      : null;
    const n = el(parent, "tdv-abs", `${pos}top:${y}px;font-family:${th.fontMono};font-variant-numeric:tabular-nums;font-size:${size}px;line-height:1;font-weight:800;color:${col};white-space:nowrap;pointer-events:none;`);
    return {
      lab, n,
      update(t, keys, o = {}) {
        const { out = null } = o;
        let v = keys[0][1];
        for (let i = 1; i < keys.length; i++) {
          if (t >= keys[i - 1][0]) {
            if (exactSteps) {
              v = t >= keys[i][0] ? keys[i][1] : keys[i - 1][1];
            } else {
              const span = Math.max(0.2, Math.min(1.1, keys[i][0] - keys[i - 1][0]));
              v = lerp(keys[i - 1][1], keys[i][1], eOutQuint(clamp((t - keys[i - 1][0]) / span)));
            }
          }
        }
        const txt = prefix + v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
        if (n.textContent !== txt) n.textContent = txt;
        const a = clamp((t - keys[0][0]) / 0.28) * (out == null ? 1 : 1 - clamp((t - out) / 0.25));
        css(n, { opacity: a.toFixed(3), visibility: a > 0.005 ? "visible" : "hidden" });
        if (lab) css(lab, { opacity: a.toFixed(3), visibility: a > 0.005 ? "visible" : "hidden" });
      }
    };
  }

  // ── 7. foot / foots: Bottom evidence & assumption footnote ─────────────────
  function foot(parent, { color, y = 846, theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const col = color || th.dim;
    const n = el(parent, "tdv-abs", `left:90px;width:1420px;top:${y}px;text-align:center;font-family:${th.fontMono};font-size:16px;line-height:22px;color:${col};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:25;pointer-events:none;opacity:0;visibility:hidden;`);
    return {
      n,
      show(t, at, out, text) {
        if (t < at || t >= out) return false;
        if (n.textContent !== text) n.textContent = text;
        const a = fadeIO(t, at, out, 0.25, 0.22);
        css(n, { opacity: a.toFixed(3), visibility: "visible" });
        return true;
      },
      hide() { css(n, { opacity: "0", visibility: "hidden" }); }
    };
  }
  function foots(f, t, list) {
    for (const [a, b, s] of list) if (f.show(t, a, b, s)) return;
    f.hide();
  }

  // ── 8. choice: RFC / Trade-off decision cards (animated + optional click) ──
  function choice(parent, options, { y = 520, w = 360, h = 156, gap = 56, colors, theme, onPick } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const cols = colors || [th.accent, th.danger, th.success];
    const total = options.length * w + (options.length - 1) * gap;
    const x0 = Math.round(W / 2 - total / 2);
    let userPicked = -1;
    const bs = options.map(([main, sub], i) => {
      const c = cols[i % cols.length];
      const b = el(
        parent,
        "tdv-abs",
        `left:${x0 + i * (w + gap)}px;top:${y}px;width:${w}px;height:${h}px;border-radius:16px;background:${th.surfaceSolid};border:2.5px solid ${c};box-shadow:0 16px 42px rgba(0,0,0,0.28);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;text-align:center;cursor:${onPick ? "pointer" : "default"};`,
        `<div style="font-family:${th.fontDisplay};font-size:36px;font-weight:900;color:${c};letter-spacing:2px;">${main}</div>${sub ? `<div style="font-family:${th.fontBody};font-size:18px;color:${th.dim};margin-top:8px;line-height:1.4;">${sub}</div>` : ""}`
      );
      if (onPick) {
        b.addEventListener("click", () => { userPicked = i; onPick(i, options[i]); });
      }
      return b;
    });
    return {
      bs,
      update(t, at = 0, o = {}) {
        const { pick = -1, pickAt = Infinity, out = null } = o;
        const activePick = userPicked >= 0 ? userPicked : (t >= pickAt ? pick : -1);
        bs.forEach((b, i) => {
          const k = spring(t - at - i * 0.14, 2.3, 0.56);
          const ko = out == null ? 0 : clamp((t - out) / 0.25);
          const picked = activePick === i;
          const dim = activePick >= 0 && activePick !== i;
          const a = clamp(k) * (1 - ko) * (dim ? 0.34 : 1);
          css(b, {
            opacity: a.toFixed(3),
            visibility: t >= at && ko < 1 ? "visible" : "hidden",
            transform: `translateY(${((1 - clamp(k)) * 34).toFixed(1)}px) scale(${(picked ? 1.06 : 1).toFixed(3)})`
          });
        });
      }
    };
  }

  // ── 9. trail: Glowing main-line path traversing nodes ──────────────────────
  function trail(parent, { pts, labels = [], color, width = 5, nodeR = 13, labelSize = 24, theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const col = color || th.accent;
    const svg = svgEl("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, parent);
    svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible;pointer-events:none;";
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2;
      d += ` C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`;
    }
    const glow = svgEl("path", { d, fill: "none", stroke: col, "stroke-width": width * 3.8, "stroke-linecap": "round", opacity: 0.22 }, svg);
    const p = svgEl("path", { d, fill: "none", stroke: col, "stroke-width": width, "stroke-linecap": "round" }, svg);
    const L = p.getTotalLength();
    const at = pts.map(([x, y]) => {
      let best = 0, bd = 1e12;
      for (let s = 0; s <= L; s += 4) {
        const q = p.getPointAtLength(s);
        const dd = (q.x - x) ** 2 + (q.y - y) ** 2;
        if (dd < bd) { bd = dd; best = s; }
      }
      return best / Math.max(1, L);
    });
    const head = el(parent, "tdv-abs", `width:${nodeR * 3}px;height:${nodeR * 3}px;border-radius:50%;background:radial-gradient(circle,#fff 0,${col} 40%,transparent 72%);margin:-${nodeR * 1.5}px 0 0 -${nodeR * 1.5}px;pointer-events:none;`);
    const nodes = pts.map(([x, y], i) => {
      const n = el(parent, "tdv-abs", `left:${x - nodeR}px;top:${y - nodeR}px;width:${nodeR * 2}px;height:${nodeR * 2}px;border-radius:50%;border:3px solid ${col};background:${th.bg};pointer-events:none;`);
      const lb = labels[i]
        ? el(parent, "tdv-abs", `left:${x - 160}px;width:320px;text-align:center;top:${y + (i % 2 ? -nodeR - labelSize - 22 : nodeR + 14)}px;font-family:${th.fontDisplay};font-size:${labelSize}px;font-weight:800;color:${th.ink};white-space:nowrap;pointer-events:none;`, labels[i])
        : null;
      return { n, lb };
    });
    return {
      svg, nodes, at,
      update(t, t0, t1, o = {}) {
        const k = (o.ease || eInOutCubic)(inv(t, t0, t1));
        for (const q of [p, glow]) {
          q.style.strokeDasharray = `${L}`;
          q.style.strokeDashoffset = String(L * (1 - k));
        }
        const h = p.getPointAtLength(L * k);
        css(head, { left: `${h.x.toFixed(1)}px`, top: `${h.y.toFixed(1)}px`, opacity: k > 0.005 && k < 0.995 ? "1" : "0" });
        nodes.forEach(({ n, lb }, i) => {
          const on = k >= at[i] - 0.005;
          css(n, { background: on ? col : th.bg, boxShadow: on ? `0 0 22px ${col}` : "none", opacity: k > 0 || i === 0 ? "1" : "0.35" });
          if (lb) css(lb, { opacity: on ? "1" : "0", transform: `translateY(${on ? 0 : 10}px)` });
        });
        return k;
      }
    };
  }

  // ── 10. cutaway: Progressive Blueprint / Architecture SVG draw-on ──────────
  function cutaway(parent, { x = 250, y = 140, w = 1100, h = 620, lines = [], blocks = [], labels = [], labelSize = 24, step = 0.12, theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const d = el(parent, "tdv-abs", `left:${x}px;top:${y}px;width:${w}px;height:${h}px;pointer-events:none;`);
    d.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke-linecap="round" stroke-linejoin="round">` +
      lines.map((l) => `<path class="q" d="${l.d}" stroke="${l.color || th.ink}" stroke-width="${l.width || 3}" ${l.dash ? `stroke-dasharray="${l.dash}"` : ""}/>`).join("") +
      blocks.map((b) => `<rect class="b" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${b.r ?? 8}" fill="${b.fill || "rgba(96,165,250,0.16)"}" stroke="${b.stroke || th.accent}" stroke-width="${b.width || 2}"/>`).join("") +
      `</svg>`;
    const L = labels.map(([txt, lx, ly, c]) => el(d, "tdv-abs", `left:${lx}px;top:${ly}px;font-family:${th.fontMono};font-size:${labelSize}px;font-weight:700;color:${c || th.ink};white-space:nowrap;`, txt));
    const Q = [...d.querySelectorAll(".q")];
    const B = [...d.querySelectorAll(".b")];
    Q.forEach((p) => {
      const n = p.getTotalLength();
      if (!p.getAttribute("stroke-dasharray")) p.style.strokeDasharray = `${n} ${n}`;
      p.dataset.L = n;
    });
    return {
      d,
      update(t, at = 0, out = null) {
        const a = fadeIO(t, at - 0.05, out, 0.2, 0.25);
        css(d, { opacity: a.toFixed(3), visibility: a > 0.005 ? "visible" : "hidden" });
        Q.forEach((p, i) => {
          const k = eInOutCubic(clamp((t - at - i * step) / 0.5));
          if (p.getAttribute("stroke-dasharray")) {
            p.style.opacity = k.toFixed(3);
          } else {
            p.style.strokeDashoffset = String(Number(p.dataset.L) * (1 - k));
          }
        });
        B.forEach((r, i) => css(r, { opacity: clamp((t - at - 0.55 - i * 0.07) / 0.22).toFixed(3) }));
        L.forEach((n, i) => css(n, { opacity: clamp((t - at - 0.45 - i * 0.22) / 0.25).toFixed(3) }));
      }
    };
  }

  // ── 11. tokens: Queue / Rate-limit / Cache block array with drop/melt ──────
  function tokens(parent, { x = 320, y = 400, n = 8, cols = 8, size = 64, gap = 16, fill, border, stagger = 0.25, theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const f = fill || th.accent;
    const bd = border || th.ink;
    const bs = [...Array(n)].map((_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      return el(
        parent,
        "tdv-abs",
        `left:${x + col * (size + gap)}px;top:${y + row * (size + gap)}px;width:${size}px;height:${size}px;border-radius:10px;background:${f};border:2px solid ${bd};box-shadow:0 8px 20px rgba(0,0,0,0.22);pointer-events:none;`
      );
    });
    return {
      bs,
      update(t, at = 0, meltAt = null, keep = n, out = null) {
        const ko = out == null ? 0 : clamp((t - out) / 0.25);
        bs.forEach((b, i) => {
          const k = eOutCubic(clamp((t - at - i * 0.06) / 0.26));
          const m = meltAt != null && i >= keep ? clamp((t - meltAt - (n - 1 - i) * stagger) / 0.45) : 0;
          const a = k * (1 - m * 0.78) * (1 - ko);
          css(b, {
            opacity: a.toFixed(3),
            visibility: k * (1 - ko) > 0.005 ? "visible" : "hidden",
            transform: `scale(${(lerp(0.55, 1, k) * (1 - m * 0.32)).toFixed(3)})`,
            background: m > 0.45 ? "transparent" : f,
            borderStyle: m > 0.45 ? "dashed" : "solid"
          });
        });
      }
    };
  }

  // ── 12. marker: Highlighter sweep over code/log/doc lines ──────────────────
  function marker(parent, { x, y, w, h, color = "rgba(255,214,0,0.48)", skew = -6 }) {
    const b = el(parent, "tdv-abs", `left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${color};transform-origin:0 50%;transform:skewX(${skew}deg) scaleX(0);border-radius:4px;pointer-events:none;z-index:8;`);
    return {
      b,
      update(t, at = 0, dur = 0.35, out = null) {
        const k = eOutCubic(clamp((t - at) / dur));
        const a = out == null ? 1 : 1 - clamp((t - out) / 0.25);
        css(b, { transform: `skewX(${skew}deg) scaleX(${k.toFixed(4)})`, opacity: a.toFixed(3), visibility: k > 0 && a > 0 ? "visible" : "hidden" });
      }
    };
  }

  // ── 13. ring: Hand-drawn ellipse stroke-on (Investigation / Chalk) ─────────
  function ring(parent, { cx, cy, rx, ry, color = "#FF3B30", width = 5, seed = 3 }) {
    const R = rng(seed), pts = [];
    for (let i = 0; i <= 64; i++) {
      const a = -0.6 + (i / 64) * Math.PI * 2.15;
      const j = 1 + (R() - 0.5) * 0.06;
      pts.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]);
    }
    const svg = svgEl("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, parent);
    svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible;pointer-events:none;z-index:12;";
    const p = svgEl("path", {
      d: "M" + pts.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join(" L"),
      fill: "none",
      stroke: color,
      "stroke-width": width,
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    }, svg);
    const L = p.getTotalLength();
    p.style.strokeDasharray = `${L}`;
    return {
      svg,
      update(t, at = 0, dur = 0.5, out = null) {
        const k = eInOutCubic(clamp((t - at) / dur));
        const a = out == null ? 1 : 1 - clamp((t - out) / 0.25);
        p.style.strokeDashoffset = String(L * (1 - k));
        css(svg, { opacity: (k > 0 ? a : 0).toFixed(3) });
      }
    };
  }

  // ── 14. focus: Smooth multi-keyframe camera pan & zoom ─────────────────────
  function focus(box, t, keys, opts = {}) {
    const w = opts.W || W;
    const h = opts.H || H;
    let cur = keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t >= keys[i - 1][0]) {
        const [ta, A] = keys[i - 1], [tb, Bk] = keys[i];
        const k = eInOutCubic(clamp((t - ta) / Math.max(0.01, tb - ta)));
        cur = { x: lerp(A.x, Bk.x, k), y: lerp(A.y, Bk.y, k), s: lerp(A.s, Bk.s, k) };
      }
    }
    css(box, {
      transformOrigin: "0 0",
      transform: `translate(${(w / 2 - cur.x * cur.s).toFixed(2)}px,${(h / 2 - cur.y * cur.s).toFixed(2)}px) scale(${cur.s.toFixed(4)})`
    });
  }

  // ── 15. bars: Staggered metric comparison bars ─────────────────────────────
  function bars(parent, { x = 280, y = 210, w = 1040, h = 460, values = [], labels = [], colors = [], max = null, fmt = (v) => String(v), gap = 0.3, theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const box = el(parent, "tdv-abs", `left:${x}px;top:${y}px;width:${w}px;height:${h}px;pointer-events:none;`);
    const m = max ?? Math.max(...values, 1);
    const bw = w / Math.max(1, values.length);
    const cols = values.map((v, i) => {
      const col = colors[i] || th.accent;
      const barH = Math.max(8, (v / m) * (h - 70));
      const b = el(box, "tdv-abs", `left:${i * bw + bw * gap / 2}px;bottom:0;width:${bw * (1 - gap)}px;height:${barH}px;background:${col};border-radius:10px 10px 0 0;transform-origin:50% 100%;`);
      const vl = el(box, "tdv-abs", `left:${i * bw}px;width:${bw}px;text-align:center;bottom:${barH + 12}px;font-family:${th.fontMono};font-size:24px;font-weight:800;color:${th.ink};`, fmt(v));
      const lb = el(box, "tdv-abs", `left:${i * bw}px;width:${bw}px;text-align:center;top:${h + 16}px;font-family:${th.fontBody};font-size:24px;font-weight:700;color:${th.dim};`, labels[i] ?? "");
      return { b, vl, lb };
    });
    return {
      box, cols,
      update(t, t0, t1, o = {}) {
        const { hl = -1, out = null } = o;
        const ko = out == null ? 0 : clamp((t - out) / 0.28);
        const vis = t >= t0 - 0.15 && ko < 1;
        css(box, { opacity: String((vis ? 1 : 0) * (1 - ko)), visibility: vis ? "visible" : "hidden" });
        cols.forEach(({ b, vl }, i) => {
          const span = Math.max(0.25, t1 - t0);
          const k = eOutCubic(clamp((t - t0 - (i / cols.length) * span * 0.45) / Math.max(0.25, span * 0.5)));
          css(b, { transform: `scaleY(${k.toFixed(4)})`, opacity: hl >= 0 && hl !== i ? "0.28" : "1" });
          css(vl, { opacity: k > 0.85 ? "1" : "0" });
        });
      }
    };
  }

  // ── 16. spread: High-concurrency fan-out / burst particle canvas ───────────
  function spread(parent, { cx = 800, cy = 450, n = 140, seed = 7, area = [220, 140, 1380, 760], color, r = 4.5, targets = null, theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const col = color || th.accent;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    cv.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;`;
    parent.appendChild(cv);
    const g = cv.getContext("2d");
    const R = rng(seed);
    const tg = targets || Array.from({ length: n }, () => [lerp(area[0], area[2], R()), lerp(area[1], area[3], R())]);
    const dl = tg.map(() => R() * 0.35);
    return {
      cv, tg,
      update(t, t0, t1, o = {}) {
        const { back = 0, alpha = 1 } = o;
        g.clearRect(0, 0, W, H);
        if (alpha <= 0.005) return;
        g.globalAlpha = alpha;
        g.fillStyle = col;
        g.shadowColor = col;
        g.shadowBlur = 10;
        const u = inv(t, t0, t1);
        tg.forEach(([x, y], i) => {
          const k = eOutCubic(clamp((u - dl[i]) / 0.65)) * (1 - back);
          if (k <= 0.001 && back === 0) return;
          g.beginPath();
          g.arc(lerp(cx, x, k), lerp(cy, y, k), r, 0, Math.PI * 2);
          g.fill();
        });
        g.globalAlpha = 1;
        g.shadowBlur = 0;
      }
    };
  }

  // ── 17. flowGraph: Multi-hop call chain, packet fly, bypass state morph ────
  function flowGraph(parent, { nodes = [], edges = [], theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const wrap = el(parent, "tdv-abs", `left:0;top:0;width:${W}px;height:${H}px;`);
    const svg = svgEl("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, wrap);
    svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible;pointer-events:none;z-index:2;";

    const nodeMap = {};
    const nodeEls = {};
    nodes.forEach((n) => {
      nodeMap[n.id] = n;
      const w = n.w || 210;
      const h = n.h || 96;
      const d = el(
        wrap,
        "tdv-abs tdv-flow-node",
        `left:${n.x - w / 2}px;top:${n.y - h / 2}px;width:${w}px;min-height:${h}px;padding:14px 18px;border-radius:14px;background:${th.surfaceSolid};border:2px solid ${th.border};box-shadow:0 12px 32px rgba(0,0,0,0.22);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;z-index:4;transition:border-color 0.2s;`
      );
      const badge = el(d, "", `font-family:${th.fontMono};font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${th.accent};margin-bottom:5px;`, n.badge || "");
      const title = el(d, "", `font-family:${th.fontDisplay};font-size:21px;font-weight:800;color:${th.ink};line-height:1.25;`, n.label || n.id);
      const status = el(d, "", `font-family:${th.fontMono};font-size:13px;font-weight:700;margin-top:6px;padding:2px 10px;border-radius:999px;display:none;`);
      nodeEls[n.id] = { d, badge, title, status, cfg: n };
    });

    const edgeEls = {};
    edges.forEach((e, idx) => {
      const id = e.id || `${e.from}->${e.to}#${idx}`;
      const a = nodeMap[e.from], b = nodeMap[e.to];
      if (!a || !b) return;
      const mx = (a.x + b.x) / 2 + (e.curveX || 0);
      const my = (a.y + b.y) / 2 + (e.curveY || 0);
      const pathD = `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`;
      const strokeColor = e.kind === "error" || e.kind === "bypass" ? th.danger : (e.kind === "async" ? th.amber : (e.kind === "success" ? th.success : th.accent));
      const base = svgEl("path", {
        d: pathD,
        fill: "none",
        stroke: th.line,
        "stroke-width": 2.5,
        "stroke-dasharray": e.kind === "async" || e.kind === "bypass" ? "9 7" : "none",
        opacity: 0.22
      }, svg);
      const active = svgEl("path", {
        d: pathD,
        fill: "none",
        stroke: strokeColor,
        "stroke-width": 4.5,
        "stroke-linecap": "round",
        "stroke-dasharray": e.kind === "async" || e.kind === "bypass" ? "10 8" : "none",
        opacity: 0
      }, svg);
      const len = active.getTotalLength();
      if (e.kind !== "async" && e.kind !== "bypass") {
        active.style.strokeDasharray = `${len}`;
      }
      const pkt = el(wrap, "tdv-abs", `width:18px;height:18px;border-radius:50%;background:${strokeColor};box-shadow:0 0 0 8px ${strokeColor}33, 0 0 22px ${strokeColor};margin:-9px 0 0 -9px;z-index:7;pointer-events:none;opacity:0;`);
      const midPt = active.getPointAtLength(len * 0.5);
      const pill = e.label
        ? el(wrap, "tdv-abs", `left:${midPt.x}px;top:${midPt.y - 24}px;transform:translate(-50%,-50%);padding:4px 12px;border-radius:999px;background:${th.surfaceSolid};border:1.5px solid ${strokeColor};font-family:${th.fontMono};font-size:15px;font-weight:700;color:${strokeColor};white-space:nowrap;z-index:8;pointer-events:none;opacity:0;box-shadow:0 6px 18px rgba(0,0,0,0.22);`, e.label)
        : null;
      edgeEls[id] = { base, active, pkt, pill, len, strokeColor, cfg: e };
    });

    // update(state):
    //   nodes: { [id]: { opacity, scale, state: "normal"|"active"|"error"|"success"|"dim"|"hidden", tag } }
    //   edges: { [id]: { draw: 0..1, packet: 0..1|null, opacity, showLabel: bool, baseOpacity } }
    return {
      wrap,
      nodes: nodeEls,
      edges: edgeEls,
      update(state = {}) {
        const ns = state.nodes || {};
        const es = state.edges || {};
        Object.keys(nodeEls).forEach((id) => {
          const item = nodeEls[id];
          const st = ns[id] || { state: "normal" };
          const mode = st.state || "normal";
          const borderCol = mode === "error" ? th.danger : (mode === "success" ? th.success : (mode === "active" ? th.accent : th.border));
          const op = st.opacity != null ? st.opacity : (mode === "hidden" ? 0 : (mode === "dim" ? 0.2 : 1));
          const sc = st.scale != null ? st.scale : (mode === "active" || mode === "error" ? 1.06 : 1);
          const shadow = mode === "active" || mode === "error" || mode === "success"
            ? `0 0 0 4px ${borderCol}33, 0 14px 36px rgba(0,0,0,0.32)`
            : "0 10px 26px rgba(0,0,0,0.2)";
          css(item.d, {
            opacity: op.toFixed(3),
            visibility: op > 0.01 ? "visible" : "hidden",
            transform: `scale(${sc.toFixed(4)})`,
            borderColor: borderCol,
            borderStyle: mode === "error" ? "dashed" : "solid",
            boxShadow: shadow
          });
          if (st.tag) {
            item.status.style.display = "inline-block";
            item.status.textContent = st.tag;
            item.status.style.color = borderCol;
            item.status.style.background = `${borderCol}22`;
          } else {
            item.status.style.display = "none";
          }
        });

        Object.keys(edgeEls).forEach((id) => {
          const item = edgeEls[id];
          const st = es[id] || {};
          const draw = clamp(st.draw ?? 0);
          const baseOp = st.baseOpacity ?? 0.16;
          item.base.setAttribute("opacity", String(baseOp));
          const actOp = st.opacity != null ? st.opacity : (draw > 0.005 ? 1 : 0);
          item.active.setAttribute("opacity", String(actOp));
          if (item.cfg.kind !== "async" && item.cfg.kind !== "bypass") {
            item.active.style.strokeDashoffset = String(item.len * (1 - draw));
          }
          if (st.packet != null && st.packet >= 0 && st.packet <= 1) {
            const pt = item.active.getPointAtLength(item.len * clamp(st.packet));
            css(item.pkt, { left: `${pt.x.toFixed(1)}px`, top: `${pt.y.toFixed(1)}px`, opacity: "1" });
          } else {
            css(item.pkt, { opacity: "0" });
          }
          if (item.pill) {
            const showLb = st.showLabel != null ? st.showLabel : draw > 0.55;
            css(item.pill, { opacity: showLb ? "1" : "0" });
          }
        });
      }
    };
  }

  // ── 18. waterfall: Latency & Concurrency Swimlane Timeline ─────────────────
  function waterfall(parent, { x = 180, y = 200, w = 1240, rowH = 58, gap = 18, totalMs = 200, rows = [], theme } = {}) {
    const th = theme || TDV.getTheme("blueprint");
    const totalH = rows.length * (rowH + gap) + 46;
    const box = el(parent, "tdv-abs", `left:${x}px;top:${y}px;width:${w}px;height:${totalH}px;`);
    const labelW = 240;
    const trackW = w - labelW - 20;

    // Axis ticks
    const axis = el(box, "tdv-abs", `left:${labelW}px;top:0;width:${trackW}px;height:30px;border-bottom:1px solid ${th.border};`);
    [0, 0.25, 0.5, 0.75, 1].forEach((f) => {
      el(axis, "tdv-abs", `left:${(f * 100).toFixed(1)}%;top:0;transform:translateX(-50%);font-family:${th.fontMono};font-size:14px;color:${th.dim};`, `${Math.round(totalMs * f)}ms`);
    });

    const cursorLine = el(box, "tdv-abs", `left:${labelW}px;top:30px;width:2px;height:${totalH - 30}px;background:${th.amber};box-shadow:0 0 12px ${th.amber};z-index:10;pointer-events:none;`);
    const rowItems = rows.map((r, i) => {
      const top = 42 + i * (rowH + gap);
      el(box, "tdv-abs", `left:0;top:${top}px;width:${labelW - 18}px;height:${rowH}px;display:flex;align-items:center;justify-content:flex-end;font-family:${th.fontDisplay};font-size:20px;font-weight:700;color:${th.ink};text-align:right;`, r.label);
      const track = el(box, "tdv-abs", `left:${labelW}px;top:${top}px;width:${trackW}px;height:${rowH}px;background:${th.surface2};border-radius:10px;border:1px solid ${th.border};overflow:hidden;`);
      const leftPct = (r.startMs / totalMs) * 100;
      const widthPct = (r.durMs / totalMs) * 100;
      const col = r.critical ? th.danger : (r.color || th.accent);
      const fill = el(track, "tdv-abs", `left:${leftPct.toFixed(2)}%;top:4px;bottom:4px;width:0%;background:${col};border-radius:7px;display:flex;align-items:center;padding-left:12px;font-family:${th.fontMono};font-size:16px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;`, r.note || `${r.durMs}ms`);
      return { r, fill, leftPct, widthPct, track };
    });

    return {
      box,
      update(t, t0, t1, o = {}) {
        const u = eOutCubic(inv(t, t0, t1));
        const curMs = u * totalMs;
        css(cursorLine, { left: `${(labelW + u * trackW).toFixed(1)}px`, opacity: u > 0 && u < 1 ? "1" : "0.35" });
        rowItems.forEach(({ r, fill, widthPct }) => {
          const prog = clamp((curMs - r.startMs) / Math.max(1, r.durMs));
          css(fill, { width: `${(widthPct * prog).toFixed(2)}%`, opacity: prog > 0.01 ? "1" : "0" });
        });
        if (o.out != null) {
          const a = 1 - clamp((t - o.out) / 0.28);
          css(box, { opacity: a.toFixed(3), visibility: a > 0.01 ? "visible" : "hidden" });
        }
      }
    };
  }

  // ── 19. codeEvidence: Log / JSON Payload / Diff card for Investigation ─────
  function codeEvidence(parent, { x = 220, y = 170, w = 1160, title = "EVIDENCE LOG", lines = [], paper = false, theme } = {}) {
    const th = theme || TDV.getTheme("investigation");
    const bg = paper ? (th.paperBg || "#EFE6D0") : th.codeBg;
    const fg = paper ? (th.paperInk || "#2A2420") : "#E2E8F0";
    const card = el(parent, "tdv-abs", `left:${x}px;top:${y}px;width:${w}px;border-radius:14px;background:${bg};border:1.5px solid ${th.border};box-shadow:0 24px 60px rgba(0,0,0,0.38);overflow:hidden;`);
    el(card, "", `padding:12px 20px;border-bottom:1px solid ${th.border};font-family:${th.fontMono};font-size:15px;font-weight:700;letter-spacing:1.5px;color:${paper ? "#6B6156" : th.accent};display:flex;justify-content:space-between;`, `<span>${title}</span><span>LIVE TRACE</span>`);
    const body = el(card, "", `padding:18px 22px;font-family:${th.fontMono};font-size:21px;line-height:1.68;color:${fg};`);
    const lineEls = lines.map((ln, idx) => {
      const text = typeof ln === "string" ? ln : ln.text;
      const kind = typeof ln === "object" ? (ln.kind || "normal") : "normal";
      const extra = kind === "add" ? `color:${th.success};` : (kind === "del" ? `color:${th.danger};text-decoration:line-through;opacity:0.85;` : (kind === "warn" ? `color:${th.danger};font-weight:700;` : ""));
      return el(body, "", `padding:3px 10px;border-radius:6px;white-space:pre;${extra}`, `<span style="opacity:0.42;margin-right:16px;user-select:none;">${String(idx + 1).padStart(2, "0")}</span>${text}`);
    });
    return {
      card, lineEls,
      update(t, at = 0, o = {}) {
        const { stagger = 0.08, hl = [], out = null } = o;
        const a = fadeIO(t, at, out, 0.3, 0.25);
        css(card, { opacity: a.toFixed(3), visibility: a > 0.005 ? "visible" : "hidden" });
        lineEls.forEach((node, i) => {
          const k = clamp((t - at - i * stagger) / 0.2);
          const isHl = hl.includes(i);
          css(node, {
            opacity: k.toFixed(3),
            background: isHl ? (paper ? "rgba(255,214,0,0.45)" : `${th.accent}28`) : "transparent",
            boxShadow: isHl ? `inset 4px 0 0 ${paper ? th.danger : th.accent}` : "none"
          });
        });
      }
    };
  }

  // ── 20. isoStack: 2.5D Isometric Architecture Layers (Painter's Order) ─────
  function isoStack(parent, { cx = 800, baseY = 690, layerW = 340, layerH = 110, depth = 32, gap = 74, layers = [], theme } = {}) {
    const th = theme || TDV.getTheme("isometric");
    const svg = svgEl("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, parent);
    svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible;pointer-events:none;";
    const hw = layerW / 2, hh = layerH / 2;

    const groups = layers.map((L, i) => {
      const y = baseY - i * gap;
      const g = svgEl("g", {}, svg);
      const top = svgEl("polygon", {
        points: `${cx},${y - hh} ${cx + hw},${y} ${cx},${y + hh} ${cx - hw},${y}`,
        fill: "#DCE3EC",
        stroke: "#64748B",
        "stroke-width": 2
      }, g);
      const left = svgEl("polygon", {
        points: `${cx - hw},${y} ${cx},${y + hh} ${cx},${y + hh + depth} ${cx - hw},${y + depth}`,
        fill: "#CBD5E1",
        stroke: "#64748B",
        "stroke-width": 2
      }, g);
      const right = svgEl("polygon", {
        points: `${cx + hw},${y} ${cx},${y + hh} ${cx},${y + hh + depth} ${cx + hw},${y + depth}`,
        fill: "#94A3B8",
        stroke: "#64748B",
        "stroke-width": 2
      }, g);
      const txt = el(parent, "tdv-abs", `left:${cx + hw + 38}px;top:${y - 16}px;font-family:${th.fontDisplay};font-size:24px;font-weight:800;color:${th.ink};white-space:nowrap;pointer-events:none;`, L.label);
      const sub = L.sub
        ? el(parent, "tdv-abs", `left:${cx + hw + 38}px;top:${y + 16}px;font-family:${th.fontMono};font-size:15px;color:${th.dim};white-space:nowrap;pointer-events:none;`, L.sub)
        : null;
      return { g, top, left, right, txt, sub, y, cfg: L };
    });

    return {
      svg, groups,
      update(t, at = 0, o = {}) {
        const { active = -1, danger = -1 } = o;
        groups.forEach((item, i) => {
          const k = eOutCubic(clamp((t - at - i * 0.14) / 0.42));
          const isAct = active === i;
          const isErr = danger === i;
          const lift = (1 - k) * 44 - (isAct || isErr ? 14 : 0);
          item.g.setAttribute("transform", `translate(0, ${lift.toFixed(1)})`);
          item.g.setAttribute("opacity", k.toFixed(3));
          const accentFill = isErr ? th.danger : (isAct ? th.accent : null);
          item.top.setAttribute("fill", accentFill ? accentFill : (th.light ? "#E2E8F0" : "#243044"));
          item.left.setAttribute("fill", accentFill ? `${accentFill}CC` : (th.light ? "#CBD5E1" : "#1A2233"));
          item.right.setAttribute("fill", accentFill ? `${accentFill}99` : (th.light ? "#94A3B8" : "#111827"));
          const labelOp = active >= 0 || danger >= 0 ? (isAct || isErr ? 1 : 0.35) : k;
          css(item.txt, { opacity: (k * labelOp).toFixed(3), color: accentFill || th.ink, transform: `translateY(${(isAct || isErr ? -8 : 0)}px)` });
          if (item.sub) css(item.sub, { opacity: (k * labelOp).toFixed(3) });
        });
      }
    };
  }

  TDV.kit = {
    ask, titleCard, chapter, keyword, stamp, counter, foot, foots, choice,
    trail, cutaway, tokens, marker, ring, focus, bars, spread,
    flowGraph, waterfall, codeEvidence, isoStack
  };
})(window);
