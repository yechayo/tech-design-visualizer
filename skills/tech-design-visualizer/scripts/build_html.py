#!/usr/bin/env python3
"""Bundle a declarative scene.js + TDV runtime into a zero-dependency single-file HTML explainer.

Usage:
  python3 build_html.py <scene.js> <output.html> [--title "Title"] [--css extra.css] [--check]
"""
import argparse
import html
import pathlib
import re
import shutil
import subprocess
import sys

SKILL_ROOT = pathlib.Path(__file__).resolve().parent.parent
RUNTIME_DIR = SKILL_ROOT / "runtime"


def escape_inline_script(code: str) -> str:
    return code.replace("</script>", "<\\/script>").replace("</SCRIPT>", "<\\/SCRIPT>")


def extract_title(scene_code: str) -> str:
    m = re.search(r"""title\s*:\s*["'`]([^"'`]+)["'`]""", scene_code)
    return m.group(1).strip() if m else "Tech Design Visualizer"


def validate_scene(scene_path: pathlib.Path, scene_code: str) -> list[str]:
    errors: list[str] = []
    if not scene_code.strip():
        errors.append("scene.js is empty.")
        return errors
    if "mount(" not in scene_code:
        errors.append("scene.js does not call mount(...) / TDV.mount(...).")
    if "beats" not in scene_code:
        errors.append("scene.js does not define a 'beats' array.")

    node_bin = shutil.which("node")
    if node_bin:
        proc = subprocess.run(
            [node_bin, "--check", str(scene_path)],
            capture_output=True,
            text=True,
        )
        if proc.returncode != 0:
            errors.append(f"JavaScript syntax error:\n{proc.stderr.strip()}")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Build a single-file HTML presentation from scene.js.")
    parser.add_argument("scene_js", help="Path to the declarative scene.js file.")
    parser.add_argument("output_html", nargs="?", help="Output path for the bundled HTML file.")
    parser.add_argument("--title", default=None, help="Override HTML document title.")
    parser.add_argument("--css", default=None, help="Optional path to extra CSS file to inline.")
    parser.add_argument("--check", action="store_true", help="Validate scene.js only without writing HTML.")
    args = parser.parse_args()

    scene_path = pathlib.Path(args.scene_js).resolve()
    if not scene_path.exists():
        print(f"Error: scene file not found: {scene_path}", file=sys.stderr)
        return 1

    scene_code = scene_path.read_text(encoding="utf-8")
    errors = validate_scene(scene_path, scene_code)
    if errors:
        print("Scene validation failed:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    if args.check:
        print(f"OK: {scene_path.name} passed validation.")
        return 0

    if not args.output_html:
        print("Error: output_html path is required unless --check is set.", file=sys.stderr)
        return 1

    shell = (RUNTIME_DIR / "shell.html").read_text(encoding="utf-8")
    themes_js = (RUNTIME_DIR / "themes.js").read_text(encoding="utf-8")
    player_js = (RUNTIME_DIR / "stage-player.js").read_text(encoding="utf-8")
    kit_js = (RUNTIME_DIR / "tech-kit.js").read_text(encoding="utf-8")
    extra_css = pathlib.Path(args.css).read_text(encoding="utf-8") if args.css else ""

    title = args.title or extract_title(scene_code)
    safe_title = html.escape(title, quote=True)

    bundled = (
        shell.replace("<!--__TITLE__-->", safe_title)
        .replace("/*__EXTRA_CSS__*/", extra_css)
        .replace("/*__THEMES_JS__*/", escape_inline_script(themes_js))
        .replace("/*__PLAYER_JS__*/", escape_inline_script(player_js))
        .replace("/*__KIT_JS__*/", escape_inline_script(kit_js))
        .replace("/*__SCENE_JS__*/", escape_inline_script(scene_code))
    )

    out_path = pathlib.Path(args.output_html).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(bundled, encoding="utf-8")
    size_kb = len(bundled.encode("utf-8")) / 1024
    print(f"Built {out_path} ({size_kb:.1f} KB, self-contained single HTML).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
