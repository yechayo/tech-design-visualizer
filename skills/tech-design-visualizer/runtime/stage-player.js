/* tech-design-visualizer · stage-player.js
 * Pure-function seek(t) timeline engine + One-Spot Tell-Then-Show coordinator + Interactive Stop Beats.
 * Logical canvas is 1600x900 (16:9), auto-scaled to fit viewport while Tell/HUD/Interactive layers stay responsive.
 */
(function (G) {
  const TDV = (G.TDV = G.TDV || {});

  // ── Math, Easing & DOM Helpers ──────────────────────────────────────────────
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const inv = (t, a, b) => clamp((t - a) / Math.max(0.0001, b - a));
  const eOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const eInCubic = (x) => Math.pow(clamp(x), 3);
  const eInOutCubic = (x) => {
    const t = clamp(x);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };
  const eOutQuint = (x) => 1 - Math.pow(1 - clamp(x), 5);
  const spring = (dt, freq = 2.4, damp = 0.55) => {
    if (dt <= 0) return 0;
    const w = freq * Math.PI * 2;
    const z = clamp(damp, 0.05, 0.99);
    const wd = w * Math.sqrt(1 - z * z);
    const val = 1 - Math.exp(-z * w * dt) * (Math.cos(wd * dt) + (z * w / wd) * Math.sin(wd * dt));
    return dt > 4 ? 1 : val;
  };
  const rng = (seed = 1) => {
    let s = (seed >>> 0) || 1;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  function el(parent, cls = "", style = "", html = "") {
    const d = document.createElement("div");
    if (cls) d.className = cls;
    if (style) d.style.cssText = style;
    if (html !== undefined && html !== null && html !== "") d.innerHTML = html;
    if (parent) parent.appendChild(d);
    return d;
  }

  function css(node, props) {
    if (!node) return;
    for (const k in props) {
      if (node.style[k] !== props[k]) node.style[k] = props[k];
    }
  }

  function svgEl(tag, attrs = {}, parent = null) {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) n.setAttribute(k, String(attrs[k]));
    if (parent) parent.appendChild(n);
    return n;
  }

  TDV.util = { clamp, lerp, inv, eOutCubic, eInCubic, eInOutCubic, eOutQuint, spring, rng, el, css, svgEl };

  // ── StagePlayer ─────────────────────────────────────────────────────────────
  const STAGE_W = 1600;
  const STAGE_H = 900;

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  TDV.mount = function mount(filmDef) {
    const params = new URLSearchParams(window.location.search);
    const qaMode = params.get("qa") === "1";

    const meta = filmDef.meta || { title: "Tech Design Visualizer" };
    const theme = TDV.getTheme(filmDef.theme || "blueprint");
    TDV.applyThemeVars(document.documentElement, theme);

    if (meta.title) document.title = meta.title;
    const titleEl = document.getElementById("tdv-title");
    const themeTagEl = document.getElementById("tdv-theme-tag");
    if (titleEl) titleEl.textContent = meta.title || "Tech Design Visualizer";
    if (themeTagEl) themeTagEl.textContent = `${theme.name} · ${theme.en}`;

    const viewport = document.getElementById("tdv-viewport");
    const scaler = document.getElementById("tdv-scaler");
    const stage = document.getElementById("tdv-stage");
    const tellLayer = document.getElementById("tdv-tell-layer");
    const tellCard = document.getElementById("tdv-tell-card");
    const tellTag = document.getElementById("tdv-tell-tag");
    const tellTitle = document.getElementById("tdv-tell-title");
    const tellBody = document.getElementById("tdv-tell-body");
    const tellBar = document.getElementById("tdv-tell-bar");
    const interLayer = document.getElementById("tdv-interactive-layer");
    const interSlot = document.getElementById("tdv-interactive-slot");
    const interResumeBtn = document.getElementById("tdv-interactive-resume");

    const btnPlay = document.getElementById("tdv-btn-play");
    const btnPrev = document.getElementById("tdv-btn-prev");
    const btnNext = document.getElementById("tdv-btn-next");
    const btnRestart = document.getElementById("tdv-btn-restart");
    const btnSpeed = document.getElementById("tdv-btn-speed");
    const scrubber = document.getElementById("tdv-scrubber");
    const scrubFill = document.getElementById("tdv-scrub-fill");
    const scrubMarkers = document.getElementById("tdv-scrub-markers");
    const timeReadout = document.getElementById("tdv-time");
    const beatReadout = document.getElementById("tdv-beat-label");

    // Style stage backdrop & decor
    stage.style.cssText = `position:relative;width:${STAGE_W}px;height:${STAGE_H}px;overflow:hidden;border-radius:12px;box-shadow:0 24px 70px rgba(0,0,0,0.38);${theme.stageCss || ""}`;
    const decorRoot = el(stage, "tdv-decor", "position:absolute;inset:0;pointer-events:none;z-index:1;");
    if (theme.decorHtml) decorRoot.innerHTML = theme.decorHtml(meta);

    const persistentRoot = el(stage, "tdv-persistent", "position:absolute;inset:0;z-index:3;");
    const beatsRoot = el(stage, "tdv-beats", "position:absolute;inset:0;z-index:5;");
    const globalRoot = el(stage, "tdv-global", "position:absolute;inset:0;pointer-events:none;z-index:20;");

    // Build normalized beat schedule
    const rawBeats = typeof filmDef.beats === "function" ? filmDef.beats(theme) : (filmDef.beats || []);
    let cursor = 0;
    const beats = rawBeats.map((b, idx) => {
      const tell = b.tell || null;
      const tellDur = tell ? (tell.dur ?? 2.8) : 0;
      const showDur = b.showDur ?? (b.dur != null ? Math.max(0.2, b.dur - tellDur) : (tell ? 0 : 4.0));
      const totalDur = tell ? (b.dur != null ? Math.max(b.dur, tellDur) : tellDur + showDur) : showDur;
      const from = cursor;
      const to = cursor + totalDur;
      cursor = to;
      const stopAt = b.interactive ? (b.stopAt != null ? from + b.stopAt : to - 0.15) : null;
      return {
        ...b,
        index: idx,
        id: b.id || `B${String(idx + 1).padStart(2, "0")}`,
        label: b.label || (tell && tell.title) || `Beat ${idx + 1}`,
        from,
        to,
        dur: totalDur,
        tell,
        tellDur,
        showFrom: from + tellDur,
        showDur: Math.max(0.001, totalDur - tellDur),
        stopAt,
        _root: null,
        _interEl: null,
        _stoppedOnce: false
      };
    });
    const totalDuration = Math.max(0.1, cursor);

    const ctx = {
      W: STAGE_W,
      H: STAGE_H,
      theme,
      meta,
      beats,
      duration: totalDuration,
      kit: TDV.kit,
      util: TDV.util,
      globalRoot,
      beatTime(id, offset = 0) {
        const b = beats.find((x) => x.id === id);
        return b ? b.from + offset : 0;
      },
      showTime(id, offset = 0) {
        const b = beats.find((x) => x.id === id);
        return b ? b.showFrom + offset : 0;
      }
    };

    // Build persistent layers
    const persistents = (filmDef.persistent || []).map((p) => {
      const layer = el(persistentRoot, "tdv-layer", "position:absolute;inset:0;");
      const state = p.build ? p.build(layer, ctx) : null;
      return { ...p, _root: layer, _state: state };
    });

    // Build per-beat layers
    beats.forEach((b) => {
      const layer = el(beatsRoot, "tdv-beat-layer", "position:absolute;inset:0;visibility:hidden;opacity:0;");
      b._root = layer;
      if (b.build) b._state = b.build(layer, ctx, b);
      if (b.interactive && b.buildInteractive) {
        const slot = el(interSlot, "tdv-inter-panel", "display:none;width:100%;");
        b._interEl = slot;
        b.buildInteractive(slot, ctx, b);
      }
    });

    // Optional global overlay builder (e.g. persistent footnotes)
    const globalOverlay = filmDef.globalOverlay ? filmDef.globalOverlay(globalRoot, ctx) : null;

    // Render scrubber beat markers
    if (scrubMarkers) {
      scrubMarkers.innerHTML = "";
      beats.forEach((b, i) => {
        const pct = (b.from / totalDuration) * 100;
        const m = el(scrubMarkers, "tdv-marker", `left:${pct.toFixed(3)}%;`);
        m.title = `${i + 1}. ${b.label}${b.interactive ? " (交互)" : ""}`;
        if (b.interactive) m.classList.add("is-interactive");
        m.addEventListener("click", (e) => {
          e.stopPropagation();
          goBeat(i, true);
        });
      });
    }

    // Viewport responsive scaling
    function fitStage() {
      const rect = viewport.getBoundingClientRect();
      const padX = rect.width <= 780 ? 8 : 28;
      const padY = rect.width <= 780 ? 8 : 22;
      const availW = Math.max(240, rect.width - padX * 2);
      const availH = Math.max(160, rect.height - padY * 2);
      const scale = Math.min(availW / STAGE_W, availH / STAGE_H, 1.0);
      scaler.style.width = `${Math.round(STAGE_W * scale)}px`;
      scaler.style.height = `${Math.round(STAGE_H * scale)}px`;
      stage.style.transformOrigin = "0 0";
      stage.style.transform = `scale(${scale.toFixed(5)})`;
    }
    window.addEventListener("resize", fitStage);
    fitStage();

    // Playback state
    const SPEEDS = [0.75, 1, 1.25, 1.5];
    let speedIdx = 1;
    let curT = 0;
    let playing = false;
    let lastTs = null;
    let rafId = null;
    let activeInterBeat = null;

    function findBeat(t) {
      for (let i = 0; i < beats.length; i++) {
        if (t < beats[i].to || i === beats.length - 1) return beats[i];
      }
      return beats[0];
    }

    function setInteractiveUI(beat) {
      if (activeInterBeat === beat) return;
      activeInterBeat = beat;
      beats.forEach((b) => {
        if (b._interEl) b._interEl.style.display = b === beat ? "block" : "none";
      });
      if (beat && beat._interEl) {
        interLayer.classList.add("active");
        stage.classList.add("is-interactive-dim");
      } else {
        interLayer.classList.remove("active");
        stage.classList.remove("is-interactive-dim");
      }
    }

    function updatePlayBtn() {
      if (!btnPlay) return;
      btnPlay.textContent = playing ? "⏸ 暂停" : (curT >= totalDuration - 0.05 ? "↻ 重播" : "▶ 播放");
      btnPlay.classList.toggle("is-playing", playing);
    }

    function seek(t, opts = {}) {
      curT = clamp(t, 0, totalDuration);
      const active = findBeat(curT);
      const localT = curT - active.from;

      // One-Spot Tell-Then-Show coordination
      const inTell = Boolean(active.tell && localT < active.tellDur);
      if (inTell) {
        const tf = clamp(localT / 0.28);
        const to = clamp((active.tellDur - localT) / 0.28);
        const alpha = Math.min(tf, to);
        tellLayer.style.opacity = alpha.toFixed(3);
        tellLayer.style.visibility = alpha > 0.01 ? "visible" : "hidden";
        tellCard.style.transform = `translateY(${((1 - eOutCubic(tf)) * 18).toFixed(1)}px) scale(${(0.97 + 0.03 * eOutCubic(tf)).toFixed(4)})`;
        if (tellTag) {
          tellTag.textContent = active.tell.tag || `${active.index + 1} / ${beats.length}`;
          tellTag.style.display = (active.tell.tag || true) ? "inline-flex" : "none";
        }
        if (tellTitle) tellTitle.textContent = active.tell.title || "";
        if (tellBody) {
          tellBody.textContent = active.tell.body || "";
          tellBody.style.display = active.tell.body ? "block" : "none";
        }
        if (tellBar) tellBar.style.width = `${(clamp(localT / active.tellDur) * 100).toFixed(1)}%`;
        stage.style.filter = `blur(${(alpha * 7).toFixed(2)}px) brightness(${(1 - alpha * (theme.light ? 0.14 : 0.45)).toFixed(3)})`;
      } else {
        tellLayer.style.opacity = "0";
        tellLayer.style.visibility = "hidden";
        stage.style.filter = "none";
      }

      // Render persistent layers
      persistents.forEach((p) => {
        if (p.render) p.render(curT, active, ctx, p._state);
      });

      // Render beat layers (keep small fade overlap around boundaries if keepAlive isn't set)
      beats.forEach((b) => {
        const isCurrent = b === active;
        const keepVisible = b.keepVisible && curT >= b.from && curT <= (b.keepUntil ?? totalDuration);
        const vis = isCurrent || keepVisible;
        if (!vis) {
          css(b._root, { visibility: "hidden", opacity: "0" });
          return;
        }
        const bLocal = curT - b.from;
        const showT = Math.max(0, bLocal - b.tellDur);
        const showU = clamp(showT / b.showDur);
        const fadeIn = b.fadeIn === 0 ? 1 : clamp(bLocal / (b.fadeIn ?? 0.25));
        const fadeOut = (keepVisible || b.index === beats.length - 1 || b.fadeOut === 0)
          ? 1
          : clamp((b.to - curT) / (b.fadeOut ?? 0.22));
        const op = inTell && isCurrent ? (b.showBehindTell ? 0.35 : 0) : Math.min(fadeIn, fadeOut);
        css(b._root, { visibility: op > 0.005 ? "visible" : "hidden", opacity: op.toFixed(3) });
        if (b.render) b.render(showT, showU, curT, ctx, b._state, b);
      });

      if (globalOverlay && globalOverlay.render) {
        globalOverlay.render(curT, active, ctx);
      }

      // Interactive stop panel visibility
      if (active.interactive && active._interEl && !inTell && curT >= active.stopAt - 0.05) {
        setInteractiveUI(active);
      } else if (!opts.keepInteractive) {
        setInteractiveUI(null);
      }

      // Update transport UI
      if (scrubFill) scrubFill.style.width = `${((curT / totalDuration) * 100).toFixed(2)}%`;
      if (timeReadout) timeReadout.textContent = `${fmtTime(curT)} / ${fmtTime(totalDuration)}`;
      if (beatReadout) {
        const phase = inTell ? "导语" : (active.interactive && activeInterBeat === active ? "交互" : "演示");
        beatReadout.textContent = `${active.index + 1}/${beats.length} · ${active.label} [${phase}]`;
      }
      if (btnPrev) btnPrev.disabled = active.index === 0 && localT < 0.4;
      if (btnNext) btnNext.disabled = active.index === beats.length - 1;
      updatePlayBtn();
    }

    function tick(ts) {
      if (!playing) return;
      if (lastTs == null) lastTs = ts;
      const dt = Math.min(0.08, (ts - lastTs) / 1000) * SPEEDS[speedIdx];
      lastTs = ts;
      const prevT = curT;
      const nextT = curT + dt;

      // Check interactive stop gate
      if (!qaMode) {
        const b = findBeat(nextT);
        if (b.interactive && !b._stoppedOnce && prevT < b.stopAt && nextT >= b.stopAt) {
          b._stoppedOnce = true;
          playing = false;
          lastTs = null;
          seek(b.stopAt);
          return;
        }
      }

      if (nextT >= totalDuration) {
        playing = false;
        lastTs = null;
        seek(totalDuration);
        return;
      }
      seek(nextT);
      rafId = requestAnimationFrame(tick);
    }

    function play() {
      if (curT >= totalDuration - 0.05) {
        beats.forEach((b) => (b._stoppedOnce = false));
        curT = 0;
      }
      if (activeInterBeat) {
        const nextIdx = activeInterBeat.index + 1;
        setInteractiveUI(null);
        if (nextIdx < beats.length && curT >= activeInterBeat.to - 0.3) {
          curT = beats[nextIdx].from;
        } else {
          curT = Math.min(totalDuration, curT + 0.08);
        }
      }
      playing = true;
      lastTs = null;
      updatePlayBtn();
      rafId = requestAnimationFrame(tick);
    }

    function pause() {
      playing = false;
      lastTs = null;
      if (rafId) cancelAnimationFrame(rafId);
      updatePlayBtn();
    }

    function togglePlay() {
      if (playing) pause();
      else play();
    }

    function goBeat(idx, autoPlay = false) {
      const i = clamp(idx, 0, beats.length - 1);
      beats.forEach((b, k) => {
        if (k >= i) b._stoppedOnce = false;
      });
      setInteractiveUI(null);
      seek(beats[i].from + 0.01);
      if (autoPlay && !playing) play();
    }

    // Event wiring
    if (btnPlay) btnPlay.addEventListener("click", togglePlay);
    if (btnRestart) btnRestart.addEventListener("click", () => goBeat(0, true));
    if (btnPrev) btnPrev.addEventListener("click", () => {
      const active = findBeat(curT);
      const target = (curT - active.from > 1.2) ? active.index : active.index - 1;
      goBeat(target, playing);
    });
    if (btnNext) btnNext.addEventListener("click", () => {
      const active = findBeat(curT);
      goBeat(active.index + 1, playing);
    });
    if (btnSpeed) btnSpeed.addEventListener("click", () => {
      speedIdx = (speedIdx + 1) % SPEEDS.length;
      btnSpeed.textContent = `${SPEEDS[speedIdx]}×`;
    });
    if (interResumeBtn) interResumeBtn.addEventListener("click", () => play());

    // Scrubber drag
    if (scrubber) {
      let dragging = false;
      const scrubTo = (clientX) => {
        const r = scrubber.getBoundingClientRect();
        const k = clamp((clientX - r.left) / Math.max(1, r.width));
        const targetT = k * totalDuration;
        beats.forEach((b) => { if (b.from >= targetT) b._stoppedOnce = false; });
        seek(targetT);
      };
      scrubber.addEventListener("pointerdown", (e) => {
        dragging = true;
        scrubber.setPointerCapture(e.pointerId);
        pause();
        scrubTo(e.clientX);
      });
      scrubber.addEventListener("pointermove", (e) => {
        if (dragging) scrubTo(e.clientX);
      });
      scrubber.addEventListener("pointerup", () => { dragging = false; });
    }

    // Keyboard controls
    window.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      if (e.code === "Space") { e.preventDefault(); togglePlay(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); goBeat(findBeat(curT).index + 1, playing); }
      else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const a = findBeat(curT);
        goBeat(curT - a.from > 1.2 ? a.index : a.index - 1, playing);
      }
      else if (e.key === "r" || e.key === "R") { goBeat(0, true); }
      else if (e.key >= "1" && e.key <= "9") {
        const n = parseInt(e.key, 10) - 1;
        if (n < beats.length) goBeat(n, playing);
      }
    });

    // Touch swipe on viewport
    let touchX = null;
    viewport.addEventListener("touchstart", (e) => { touchX = e.changedTouches[0].screenX; }, { passive: true });
    viewport.addEventListener("touchend", (e) => {
      if (touchX == null) return;
      const dx = e.changedTouches[0].screenX - touchX;
      touchX = null;
      if (Math.abs(dx) > 55) {
        const a = findBeat(curT);
        goBeat(dx < 0 ? a.index + 1 : a.index - 1, false);
      }
    }, { passive: true });

    // QA & Layout Metrics Hook
    function getMetrics() {
      const sRect = stage.getBoundingClientRect();
      const vRect = viewport.getBoundingClientRect();
      const overflows = [];
      const visibleEls = stage.querySelectorAll("div, span, pre");
      visibleEls.forEach((node) => {
        const st = getComputedStyle(node);
        if (st.visibility === "hidden" || parseFloat(st.opacity) < 0.05) return;
        if (node.classList.contains("tdv-decor") || node.classList.contains("tdv-beat-layer") || node.classList.contains("tdv-layer")) return;
        if (!node.textContent || !node.textContent.trim()) return;
        if (node.children.length > 0 && node.tagName !== "PRE") return;
        const r = node.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        if (r.left < sRect.left - 8 || r.right > sRect.right + 8 || r.top < sRect.top - 8 || r.bottom > sRect.bottom + 8) {
          overflows.push({
            text: node.textContent.trim().slice(0, 32),
            left: Math.round(r.left - sRect.left),
            right: Math.round(r.right - sRect.right),
            top: Math.round(r.top - sRect.top),
            bottom: Math.round(r.bottom - sRect.bottom)
          });
        }
      });
      return {
        t: Number(curT.toFixed(3)),
        duration: Number(totalDuration.toFixed(3)),
        viewport: { w: Math.round(vRect.width), h: Math.round(vRect.height) },
        stage: { w: Math.round(sRect.width), h: Math.round(sRect.height) },
        overflows: overflows.slice(0, 12)
      };
    }

    window.__stage = {
      seek: (t) => { pause(); seek(t); },
      play,
      pause,
      goBeat,
      duration: totalDuration,
      theme: theme.key,
      beats: beats.map((b) => ({
        id: b.id,
        label: b.label,
        from: Number(b.from.toFixed(3)),
        to: Number(b.to.toFixed(3)),
        tellDur: Number(b.tellDur.toFixed(3)),
        showFrom: Number(b.showFrom.toFixed(3)),
        interactive: Boolean(b.interactive)
      })),
      getMetrics
    };

    // Initial render & autoplay (unless ?qa=1 or autoplay:false)
    seek(0);
    if (!qaMode && filmDef.autoplay !== false) {
      setTimeout(() => play(), 180);
    }
    return window.__stage;
  };
})(window);
