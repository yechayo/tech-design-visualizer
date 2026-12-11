#!/usr/bin/env python3
"""Recommend Top-3 engineering styles and narrative template for a technical topic.

Usage:
  python3 recommend_style.py "为什么一半请求绕过了网关审计日志" [--top 3] [--json]
"""
import argparse
import json
import pathlib
import sys

SKILL_ROOT = pathlib.Path(__file__).resolve().parent.parent
CATALOG_PATH = SKILL_ROOT / "styles" / "catalog.json"

FALLBACK_ORDER = [
    "blueprint",
    "investigation",
    "darkmath",
    "isometric",
    "keynote",
    "metro",
    "chalk",
    "editorial",
]


def recommend(topic: str, top: int = 3) -> list[dict]:
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    styles = catalog["styles"]
    templates = catalog["templates"]
    topic_l = topic.lower()

    scored = []
    for s in styles:
        hits = [k for k in s.get("keywords", []) if len(k) >= 2 and k.lower() in topic_l]
        tone_hits = [k for k in s.get("tone", []) if k.lower() in topic_l]
        score = sum(2 + len(k) for k in hits) + len(tone_hits)
        scored.append((score, s, hits + tone_hits))

    scored.sort(key=lambda x: (-x[0], x[1].get("no", 99)))

    picks = []
    used_keys = set()
    used_fams = set()

    for sc, s, hits in scored:
        if sc <= 0 or len(picks) >= top:
            continue
        fam = s.get("fam", "")
        if fam in used_fams and len(picks) < top - 1:
            continue
        picks.append((sc, s, hits))
        used_keys.add(s["key"])
        used_fams.add(fam)

    by_key = {s["key"]: s for s in styles}
    for key in FALLBACK_ORDER:
        if len(picks) >= top:
            break
        if key in used_keys or key not in by_key:
            continue
        s = by_key[key]
        if picks and s.get("fam") in used_fams:
            continue
        picks.append((0, s, []))
        used_keys.add(key)
        used_fams.add(s.get("fam", ""))

    # Fill if still short
    for key in FALLBACK_ORDER:
        if len(picks) >= top:
            break
        if key not in used_keys and key in by_key:
            picks.append((0, by_key[key], []))
            used_keys.add(key)

    result = []
    for idx, (sc, s, hits) in enumerate(picks[:top], start=1):
        tpl = s.get("templates", ["C"])[0]
        why = (
            f"命中关键词「{'、'.join(hits[:4])}」，正适合「{s['fit']}」"
            if hits
            else f"作为差异化备选，适合「{s['fit']}」"
        )
        result.append(
            {
                "rank": idx,
                "key": s["key"],
                "name": s["name"],
                "en": s["en"],
                "fam": s["fam"],
                "light": s.get("light", False),
                "score": sc,
                "one": s["one"],
                "why": why,
                "template": tpl,
                "template_name": templates.get(tpl, ""),
                "style_doc": str(SKILL_ROOT / "styles" / s["key"] / "STYLE.md"),
            }
        )
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description="Recommend engineering visual styles for a topic.")
    parser.add_argument("topic", nargs="+", help="Topic description or keywords.")
    parser.add_argument("--top", type=int, default=3, help="Number of styles to recommend.")
    parser.add_argument("--json", action="store_true", help="Emit JSON output.")
    args = parser.parse_args()

    topic = " ".join(args.topic).strip()
    recs = recommend(topic, top=args.top)

    if args.json:
        print(json.dumps(recs, ensure_ascii=False, indent=2))
        return 0

    print(f"主题：{topic}\n")
    for item in recs:
        badge = "（推荐）" if item["rank"] == 1 else ""
        tone = "浅色" if item["light"] else "深色"
        print(f"{item['rank']}. {item['name']}{badge} [{item['key']} · {tone} · {item['fam']}]")
        print(f"   风格：{item['one']}")
        print(f"   理由：{item['why']}")
        print(f"   建议母版：{item['template']} · {item['template_name']}")
        print(f"   规范文件：{item['style_doc']}\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
