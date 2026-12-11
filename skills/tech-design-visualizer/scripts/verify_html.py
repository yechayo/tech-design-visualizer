#!/usr/bin/env python3
"""Visual QA verifier for tech-design-visualizer single-file HTML outputs.

Drives window.__stage.seek(t) via Playwright headless Chromium at desktop (1440x900)
and mobile (390x844) viewports, collects JS errors + layout overflow metrics,
and stitches labeled contact sheets (qa_desktop.png, qa_mobile.png).

Usage:
  python3 verify_html.py <output.html> [--out-dir <qa_dir>] [--no-mobile]
"""
import argparse
import io
import json
import math
import os
import pathlib
import sys


def maybe_reexec_with_playwright_python() -> None:
    """If current python lacks playwright or PIL, transparently re-exec with CINE_PY / ~/.venvs/cine."""
    try:
        import playwright  # noqa: F401
        import PIL  # noqa: F401
        return
    except ImportError:
        pass

    if os.environ.get("_TDV_REEXEC") == "1":
        return

    candidates = []
    if os.environ.get("CINE_PY"):
        candidates.append(pathlib.Path(os.environ["CINE_PY"]).expanduser())
    candidates.append(pathlib.Path.home() / ".venvs" / "cine" / "bin" / "python")

    for py in candidates:
        try:
            exists = py.exists()
            same = exists and os.path.abspath(str(py)) == os.path.abspath(sys.executable)
        except OSError:
            continue
        if exists and not same:
            env = dict(os.environ)
            env["_TDV_REEXEC"] = "1"
            os.execve(str(py), [str(py), *sys.argv], env)


maybe_reexec_with_playwright_python()


def pick_sample_points(beats: list[dict], duration: float) -> list[dict]:
    points = []
    for b in beats:
        bid = b["id"]
        lbl = b["label"]
        if b.get("tellDur", 0) > 0.2:
            points.append(
                {
                    "t": min(duration, b["from"] + b["tellDur"] * 0.5),
                    "tag": f"{bid} TELL · {lbl[:14]}",
                }
            )
        show_from = b.get("showFrom", b["from"])
        show_dur = max(0.1, b["to"] - show_from)
        points.append(
            {
                "t": min(duration, show_from + show_dur * 0.6),
                "tag": f"{bid} SHOW · {lbl[:14]}",
            }
        )
        if b.get("interactive"):
            points.append(
                {
                    "t": min(duration, max(show_from, b["to"] - 0.12)),
                    "tag": f"{bid} INTERACTIVE",
                }
            )
    return points


def load_label_font(size: int = 14):
    from PIL import ImageFont

    candidates = [
        "/System/Library/Fonts/PingFang.ttc",
        "/System/Library/Fonts/STHeiti Medium.ttc",
        "/System/Library/Fonts/Hiragino Sans GB.ttc",
        "/Library/Fonts/Arial Unicode.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                continue
    return ImageFont.load_default()


def build_contact_sheet(frames: list[tuple[str, bytes, int]], cols: int, thumb_w: int, out_path: pathlib.Path) -> None:
    from PIL import Image, ImageDraw

    if not frames:
        return
    sample_im = Image.open(io.BytesIO(frames[0][1]))
    aspect = sample_im.height / max(1, sample_im.width)
    thumb_h = int(thumb_w * aspect)
    header_h = 32
    pad = 14
    rows = math.ceil(len(frames) / cols)
    sheet_w = cols * thumb_w + (cols + 1) * pad
    sheet_h = rows * (thumb_h + header_h) + (rows + 1) * pad

    sheet = Image.new("RGB", (sheet_w, sheet_h), (16, 18, 24))
    draw = ImageDraw.Draw(sheet)
    font = load_label_font(14 if thumb_w >= 360 else 11)

    for idx, (label, png_bytes, ov_count) in enumerate(frames):
        r = idx // cols
        c = idx % cols
        x = pad + c * (thumb_w + pad)
        y = pad + r * (thumb_h + header_h + pad)
        bar_col = (145, 36, 36) if ov_count > 0 else (30, 36, 48)
        draw.rectangle([x, y, x + thumb_w, y + header_h], fill=bar_col)
        suffix = f" [OV:{ov_count}]" if ov_count > 0 else " [OK]"
        draw.text((x + 8, y + 7), (label + suffix)[:48], fill=(240, 244, 250), font=font)
        im = Image.open(io.BytesIO(png_bytes)).convert("RGB").resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        sheet.paste(im, (x, y + header_h))

    sheet.save(out_path, optimize=True)


def run_visual_qa(html_path: pathlib.Path, out_dir: pathlib.Path, include_mobile: bool) -> int:
    try:
        from playwright.sync_api import sync_playwright
        import PIL  # noqa: F401
    except ImportError:
        print(
            "Warning: Playwright or Pillow not available; running static fallback check only.\n"
            "Tip: set CINE_PY=~/.venvs/cine/bin/python to enable contact-sheet visual QA.",
            file=sys.stderr,
        )
        content = html_path.read_text(encoding="utf-8")
        ok = "window.TDV" in content and "tdv-stage" in content
        print("Static fallback:", "PASS" if ok else "FAIL")
        return 0 if ok else 1

    out_dir.mkdir(parents=True, exist_ok=True)
    url = html_path.resolve().as_uri() + "?qa=1"
    errors: list[str] = []
    report = {"html": str(html_path), "desktop": {}, "mobile": {}, "errors": errors}

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        def capture_profile(name: str, vp: dict, cols: int, thumb_w: int, subset_only: bool = False):
            page = browser.new_page(viewport=vp, device_scale_factor=1)
            page.on("pageerror", lambda err: errors.append(f"[{name} pageerror] {err}"))
            page.on(
                "console",
                lambda msg: errors.append(f"[{name} console.error] {msg.text}")
                if msg.type == "error"
                else None,
            )
            page.goto(url, wait_until="load")
            page.wait_for_function("() => Boolean(window.__stage)", timeout=10000)

            info = page.evaluate("() => ({ duration: window.__stage.duration, theme: window.__stage.theme, beats: window.__stage.beats })")
            samples = pick_sample_points(info["beats"], info["duration"])
            if subset_only and len(samples) > 8:
                step = max(1, len(samples) // 8)
                samples = samples[::step][:8]

            frames = []
            overflow_frames = []
            for s in samples:
                page.evaluate("(t) => window.__stage.seek(t)", s["t"])
                page.wait_for_timeout(45)
                metrics = page.evaluate("() => window.__stage.getMetrics()")
                ov = metrics.get("overflows", [])
                if ov:
                    overflow_frames.append({"t": s["t"], "tag": s["tag"], "overflows": ov})
                png = page.screenshot(type="png")
                frames.append((f"{s['tag']} ({s['t']:.1f}s)", png, len(ov)))

            sheet_path = out_dir / f"qa_{name}.png"
            build_contact_sheet(frames, cols=cols, thumb_w=thumb_w, out_path=sheet_path)
            page.close()
            return {
                "sheet": str(sheet_path),
                "frames": len(frames),
                "duration": info["duration"],
                "theme": info["theme"],
                "overflow_frames": overflow_frames,
            }

        report["desktop"] = capture_profile("desktop", {"width": 1440, "height": 900}, cols=3, thumb_w=460)
        if include_mobile:
            report["mobile"] = capture_profile("mobile", {"width": 390, "height": 844}, cols=4, thumb_w=240, subset_only=True)

        browser.close()

    report_path = out_dir / "qa_report.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Theme: {report['desktop'].get('theme')} · Duration: {report['desktop'].get('duration')}s")
    print(f"Desktop sheet: {report['desktop'].get('sheet')} ({report['desktop'].get('frames')} frames, {len(report['desktop'].get('overflow_frames', []))} overflow frames)")
    if include_mobile:
        print(f"Mobile sheet:  {report['mobile'].get('sheet')} ({report['mobile'].get('frames')} frames, {len(report['mobile'].get('overflow_frames', []))} overflow frames)")
    if errors:
        print("JS Errors detected:", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1

    print("QA Result: PASS (0 JS errors). Inspect the contact sheets with read_file to verify visual polish.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Run Playwright contact-sheet visual QA on a TDV HTML file.")
    parser.add_argument("html_path", help="Path to the built single-file HTML.")
    parser.add_argument("--out-dir", default=None, help="Directory for QA contact sheets and report.")
    parser.add_argument("--no-mobile", action="store_true", help="Skip mobile viewport capture.")
    args = parser.parse_args()

    html_path = pathlib.Path(args.html_path).resolve()
    if not html_path.exists():
        print(f"Error: HTML file not found: {html_path}", file=sys.stderr)
        return 1

    out_dir = pathlib.Path(args.out_dir).resolve() if args.out_dir else (html_path.parent / f"{html_path.stem}_qa")
    return run_visual_qa(html_path, out_dir, include_mobile=not args.no_mobile)


if __name__ == "__main__":
    sys.exit(main())
