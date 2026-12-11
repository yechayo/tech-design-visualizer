/* tech-design-visualizer · themes.js
 * 8 pure-code engineering visual systems adapted from vibe-knowledge + tech-design-visualizer.
 * Zero external fonts/CDNs required; system CJK + mono fallbacks keep single-file HTML self-contained.
 */
(function (G) {
  const TDV = (G.TDV = G.TDV || {});

  const SANS = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", Roboto, sans-serif';
  const SERIF = '"Songti SC", "STSong", "Noto Serif SC", Georgia, "Times New Roman", serif';
  const KAITI = '"Kaiti SC", "STKaiti", "KaiTi", "PingFang SC", serif';
  const MONO = 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, "JetBrains Mono", monospace';

  TDV.THEMES = {
    blueprint: {
      key: "blueprint",
      name: "蓝图专利图",
      en: "BLUEPRINT",
      light: false,
      bg: "#0F3460",
      bgOuter: "#0A2342",
      surface: "rgba(15, 52, 96, 0.92)",
      surfaceSolid: "#123F74",
      surface2: "#194C8A",
      border: "rgba(234, 242, 255, 0.32)",
      ink: "#EAF2FF",
      dim: "#9CC0E8",
      accent: "#60A5FA",
      accent2: "#FF6B5B",
      danger: "#FF6B5B",
      success: "#4ADE80",
      amber: "#FBBF24",
      line: "rgba(234, 242, 255, 0.65)",
      codeBg: "#081C36",
      fontDisplay: SANS,
      fontBody: SANS,
      fontMono: MONO,
      fontHand: KAITI,
      stageCss: `
        background-color: #123F74;
        background-image:
          linear-gradient(rgba(234,242,255,0.06) 1px, transparent 1px),
          linear-gradient(90deg, rgba(234,242,255,0.06) 1px, transparent 1px),
          linear-gradient(rgba(234,242,255,0.14) 1px, transparent 1px),
          linear-gradient(90deg, rgba(234,242,255,0.14) 1px, transparent 1px);
        background-size: 40px 40px, 40px 40px, 200px 200px, 200px 200px;
      `,
      decorHtml: (meta) => `
        <div style="position:absolute;inset:22px;border:1.5px solid rgba(234,242,255,0.38);pointer-events:none;">
          <div style="position:absolute;inset:5px;border:1px dashed rgba(234,242,255,0.16);"></div>
        </div>
        <div style="position:absolute;right:34px;bottom:34px;border:1.5px solid rgba(234,242,255,0.45);background:rgba(12,41,78,0.88);padding:8px 14px;font-family:${MONO};font-size:12px;color:#EAF2FF;line-height:1.55;pointer-events:none;z-index:2;">
          <div style="color:#9CC0E8;letter-spacing:1.5px;">FIG. 01 // BLUEPRINT SPEC</div>
          <div style="font-weight:700;">${(meta && meta.title) ? meta.title.slice(0, 26) : "SYSTEM ARCHITECTURE"}</div>
        </div>
      `
    },

    darkmath: {
      key: "darkmath",
      name: "深色数学",
      en: "DARK MATH",
      light: false,
      bg: "#0F1014",
      bgOuter: "#090A0D",
      surface: "rgba(18, 20, 28, 0.92)",
      surfaceSolid: "#161822",
      surface2: "#202434",
      border: "rgba(236, 236, 236, 0.16)",
      ink: "#ECECEC",
      dim: "#94A3B8",
      accent: "#58C4DD",
      accent2: "#F4D35E",
      danger: "#FC6255",
      success: "#83C167",
      amber: "#F4D35E",
      line: "rgba(88, 196, 221, 0.55)",
      codeBg: "#0A0B0F",
      fontDisplay: SERIF,
      fontBody: SANS,
      fontMono: MONO,
      fontHand: SERIF,
      stageCss: `
        background: radial-gradient(ellipse at 50% 45%, #161925 0%, #0F1014 72%, #090A0D 100%);
      `,
      decorHtml: () => `
        <div style="position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,0.06) 1px, transparent 0);background-size:48px 48px;pointer-events:none;opacity:0.45;"></div>
      `
    },

    isometric: {
      key: "isometric",
      name: "等轴测剖面",
      en: "ISOMETRIC",
      light: true,
      bg: "#EEF1F4",
      bgOuter: "#DCE2E9",
      surface: "rgba(255, 255, 255, 0.94)",
      surfaceSolid: "#FFFFFF",
      surface2: "#E4E9EF",
      border: "#CBD5E1",
      ink: "#1E293B",
      dim: "#64748B",
      accent: "#FF7A1A",
      accent2: "#2563EB",
      danger: "#E12D39",
      success: "#059669",
      amber: "#D97706",
      line: "rgba(30, 41, 59, 0.35)",
      codeBg: "#1E293B",
      fontDisplay: SANS,
      fontBody: SANS,
      fontMono: MONO,
      fontHand: SANS,
      stageCss: `
        background-color: #EEF1F4;
        background-image:
          linear-gradient(30deg, rgba(15,23,42,0.04) 1px, transparent 1px),
          linear-gradient(150deg, rgba(15,23,42,0.04) 1px, transparent 1px);
        background-size: 56px 32px;
      `,
      decorHtml: () => `
        <div style="position:absolute;left:32px;top:24px;width:16px;height:16px;border-left:2px solid #94A3B8;border-top:2px solid #94A3B8;pointer-events:none;"></div>
        <div style="position:absolute;right:32px;top:24px;width:16px;height:16px;border-right:2px solid #94A3B8;border-top:2px solid #94A3B8;pointer-events:none;"></div>
        <div style="position:absolute;left:32px;bottom:24px;width:16px;height:16px;border-left:2px solid #94A3B8;border-bottom:2px solid #94A3B8;pointer-events:none;"></div>
        <div style="position:absolute;right:32px;bottom:24px;width:16px;height:16px;border-right:2px solid #94A3B8;border-bottom:2px solid #94A3B8;pointer-events:none;"></div>
      `
    },

    investigation: {
      key: "investigation",
      name: "视觉调查",
      en: "VISUAL INVESTIGATION",
      light: false,
      bg: "#101114",
      bgOuter: "#090A0C",
      surface: "rgba(22, 24, 29, 0.94)",
      surfaceSolid: "#181A20",
      surface2: "#242730",
      border: "rgba(239, 230, 208, 0.18)",
      ink: "#EFE6D0",
      dim: "#A1998A",
      accent: "#FFD600",
      accent2: "#FF3B30",
      danger: "#FF3B30",
      success: "#34D399",
      amber: "#FFD600",
      line: "rgba(239, 230, 208, 0.4)",
      codeBg: "#1A1815",
      paperBg: "#EFE6D0",
      paperInk: "#2A2420",
      fontDisplay: SERIF,
      fontBody: SANS,
      fontMono: MONO,
      fontHand: KAITI,
      stageCss: `
        background: radial-gradient(ellipse at 50% 42%, #1C1E24 0%, #101114 70%, #090A0C 100%);
      `,
      decorHtml: () => `
        <div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%, transparent 58%, rgba(0,0,0,0.48) 100%);pointer-events:none;z-index:1;"></div>
      `
    },

    keynote: {
      key: "keynote",
      name: "发布会极简",
      en: "KEYNOTE",
      light: false,
      bg: "#000000",
      bgOuter: "#000000",
      surface: "rgba(20, 20, 24, 0.92)",
      surfaceSolid: "#141418",
      surface2: "#1F1F26",
      border: "rgba(255, 255, 255, 0.14)",
      ink: "#F5F5F7",
      dim: "#86868B",
      accent: "#F2A54A",
      accent2: "#38BDF8",
      danger: "#FF453A",
      success: "#30D158",
      amber: "#FFE7A3",
      line: "rgba(245, 245, 247, 0.25)",
      codeBg: "#0D0D10",
      fontDisplay: SANS,
      fontBody: SANS,
      fontMono: MONO,
      fontHand: SANS,
      stageCss: `
        background: radial-gradient(circle at 50% 45%, rgba(40, 82, 160, 0.22) 0%, #000000 62%);
      `,
      decorHtml: () => ""
    },

    metro: {
      key: "metro",
      name: "地铁线路图",
      en: "METRO MAP",
      light: true,
      bg: "#FAFAF7",
      bgOuter: "#ECECE6",
      surface: "rgba(255, 255, 255, 0.96)",
      surfaceSolid: "#FFFFFF",
      surface2: "#F1F1EC",
      border: "#D6D6CE",
      ink: "#1A1A1A",
      dim: "#6B6B63",
      accent: "#E4002B",
      accent2: "#F2A900",
      danger: "#E4002B",
      success: "#00843D",
      amber: "#F2A900",
      line: "#1A1A1A",
      codeBg: "#1A1A1A",
      fontDisplay: SANS,
      fontBody: SANS,
      fontMono: MONO,
      fontHand: SANS,
      stageCss: `
        background-color: #FAFAF7;
        background-image: radial-gradient(rgba(26,26,26,0.08) 1px, transparent 0);
        background-size: 32px 32px;
      `,
      decorHtml: () => `
        <div style="position:absolute;left:0;right:0;top:0;height:6px;background:linear-gradient(90deg,#E4002B 0 38%,#F2A900 38% 68%,#0066B3 68% 100%);pointer-events:none;z-index:2;"></div>
      `
    },

    chalk: {
      key: "chalk",
      name: "粉笔黑板",
      en: "CHALKBOARD",
      light: false,
      bg: "#1F4A42",
      bgOuter: "#14312C",
      surface: "rgba(24, 58, 52, 0.94)",
      surfaceSolid: "#1A3F38",
      surface2: "#24574D",
      border: "rgba(238, 236, 227, 0.26)",
      ink: "#EEECE3",
      dim: "#B2CEC7",
      accent: "#F5D76E",
      accent2: "#F28B82",
      danger: "#F28B82",
      success: "#8CE0A7",
      amber: "#F5D76E",
      line: "rgba(238, 236, 227, 0.72)",
      codeBg: "#14312C",
      fontDisplay: KAITI,
      fontBody: SANS,
      fontMono: MONO,
      fontHand: KAITI,
      stageCss: `
        background: radial-gradient(ellipse at 50% 45%, #26594F 0%, #1F4A42 62%, #173A33 100%);
      `,
      decorHtml: () => `
        <div style="position:absolute;left:0;right:0;bottom:0;height:14px;background:linear-gradient(180deg,#8C6239,#5E3F21);box-shadow:0 -3px 10px rgba(0,0,0,0.35);pointer-events:none;z-index:2;"></div>
        <div style="position:absolute;inset:0;background:radial-gradient(circle at 26% 32%, rgba(255,255,255,0.045) 0%, transparent 42%), radial-gradient(circle at 74% 64%, rgba(255,255,255,0.035) 0%, transparent 38%);pointer-events:none;"></div>
      `
    },

    editorial: {
      key: "editorial",
      name: "杂志编辑",
      en: "EDITORIAL",
      light: true,
      bg: "#F6F1E7",
      bgOuter: "#EAE2D3",
      surface: "rgba(255, 253, 249, 0.96)",
      surfaceSolid: "#FFFDF9",
      surface2: "#ECE4D4",
      border: "#D2C6B2",
      ink: "#1E1B17",
      dim: "#6B6156",
      accent: "#B3261E",
      accent2: "#1D4ED8",
      danger: "#B3261E",
      success: "#15803D",
      amber: "#B45309",
      line: "rgba(30, 27, 23, 0.35)",
      codeBg: "#1E1B17",
      fontDisplay: SERIF,
      fontBody: SERIF,
      fontMono: MONO,
      fontHand: SERIF,
      stageCss: `
        background-color: #F6F1E7;
      `,
      decorHtml: (meta) => `
        <div style="position:absolute;left:56px;right:56px;top:36px;border-top:2px solid #1E1B17;border-bottom:1px solid #1E1B17;height:6px;pointer-events:none;z-index:2;"></div>
        <div style="position:absolute;left:56px;top:14px;font-family:${MONO};font-size:12px;letter-spacing:2px;color:#6B6156;pointer-events:none;z-index:2;">TECH DESIGN REVIEW // ${(meta && meta.en) ? meta.en : "BRIEF"}</div>
      `
    }
  };

  TDV.getTheme = function (key) {
    return TDV.THEMES[key] || TDV.THEMES.blueprint;
  };

  TDV.applyThemeVars = function (rootEl, theme) {
    const vars = {
      "--bg": theme.bg,
      "--bg-outer": theme.bgOuter,
      "--surface": theme.surface,
      "--surface-solid": theme.surfaceSolid,
      "--surface-2": theme.surface2,
      "--border": theme.border,
      "--ink": theme.ink,
      "--dim": theme.dim,
      "--accent": theme.accent,
      "--accent2": theme.accent2,
      "--danger": theme.danger,
      "--success": theme.success,
      "--amber": theme.amber,
      "--line": theme.line,
      "--code-bg": theme.codeBg,
      "--font-display": theme.fontDisplay,
      "--font-body": theme.fontBody,
      "--font-mono": theme.fontMono,
      "--font-hand": theme.fontHand
    };
    Object.keys(vars).forEach((k) => rootEl.style.setProperty(k, vars[k]));
    rootEl.dataset.theme = theme.key;
    rootEl.dataset.light = theme.light ? "1" : "0";
  };
})(window);
