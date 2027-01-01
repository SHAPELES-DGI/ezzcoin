#!/usr/bin/env python3
"""The small slice of the player list and the card-picture list that the home page's first screen needs.

The home page shows three rows of cards (new cards, most watched, trending). Loading the whole player list
(data/players.json, about 800 KB compressed) and every card picture address (data/card-renders.json, about
550 KB) just for those rows made a first visit about 1.8 MB. This writes data/home-cards.json with only the
players and card pictures those rows can show; the full files still load as soon as a visitor opens another
tab, searches, or a row shows a card that isn't in this slice (card-art.js notices and loads the rest).

Written by the market workflow after the price, trending and desk steps. Standard library only.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[1])
DATA = ROOT / "data"


def read(name, fallback):
    try:
        return json.loads((DATA / name).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return fallback


def tokens(name):
    plain = unicodedata.normalize("NFD", str(name or "")).encode("ascii", "ignore").decode().lower()
    return set(re.findall(r"[a-z0-9]+", plain))


def fid_of(url):
    m = re.search(r"/player/(\d+)", str(url or ""))
    return int(m.group(1)) if m else None


def build():
    roster = read("players.json", {"cols": [], "rows": []})
    renders = read("card-renders.json", {})
    card_ids = read("card-ids.json", {})
    trending = read("trending.json", {}).get("cards", [])
    watched = read("prices.json", {}).get("players", {})
    top = read("topprices.json", {}).get("players", {})
    new = read("newcards.json", {})
    legends = read("legends.json", {})
    photos = read("card-art.json", {})
    try:
        names_map = json.loads((ROOT / "p" / "cardnames.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        names_map = {}
    if not roster.get("rows") or not renders:
        return None

    # Keep every possible match for trending cards (including ambiguous matches) rather than
    # making a new identity decision here. The browser applies its existing exact matching.
    def card_keys(c):
        return {int(k) for k in (c.get("gid"), c.get("fid"), c.get("eaId"), c.get("baseId")) if k not in (None, "")}

    def similar(a, b):
        return bool(a and b and (a <= b or b <= a))

    names = [(tokens(c.get("name")), c.get("ovr")) for c in trending]
    want_fids = {int(f) for c in trending for f in [c.get("fid") if c.get("fid") not in (None, "") else fid_of(c.get("url"))] if f is not None}
    want_items = {int(k) for c in trending for k in [c.get("eaId")] if k}
    want_items.update(int(k) - 1000000000 if int(k) >= 1000000000 else int(k) for k in watched)
    for c in read("snapshot.json", {}).get("meta", []):
        if c.get("eaId"):
            want_items.add(int(c["eaId"]))

    def relevant(c):
        return bool(card_keys(c) & (want_items | want_fids)) or any(c.get("ovr") == o and similar(tokens(c.get("name")), t) for t, o in names)

    ranked = sorted(new.get("cards", []), key=lambda c: (str(c.get("added") or ""), int(c.get("ovr") or 0)), reverse=True)
    first = ranked[:20]
    chosen_new = first + [c for c in ranked[20:] if relevant(c)]
    chosen_legends = [c for c in legends.get("cards", []) if relevant(c)]
    specials = chosen_new + chosen_legends
    items = set(want_items)
    for c in specials:
        items.update(card_keys(c))

    # Players the rows can name: watched cards, trending by exact ID, FUT.GG ID or matching name.
    ids = {int(k) for k in watched if int(k) < 1000000000} | want_items
    for k, p in top.items():
        if fid_of(p.get("url")) in want_fids or any(similar(t, tokens(p.get("name"))) for t, _ in names):
            ids.add(int(k))
            items.add(int(k))
    ci = {c: i for i, c in enumerate(roster["cols"])}
    rows = []
    for r in roster["rows"]:
        i, own = r[ci["id"]], tokens(r[ci["name"]]) | tokens(r[ci["full"]] if "full" in ci else "")
        if i in ids or any(similar(t, own) and r[ci["ovr"]] == o for t, o in names):
            rows.append(r)
            items.add(int(i))

    keys = set()
    for i in items:
        keys.update({str(i), "f:" + str(i)})
        if str(i) in card_ids:
            keys.add(str(card_ids[str(i)]))
    found = {k: renders[k] for k in sorted(keys) if k in renders}
    checked = sorted(k for k in keys if k not in renders and not k.startswith("f:"))
    mapped = {str(i): card_ids[str(i)] for i in sorted(items) if str(i) in card_ids}
    short_names = {str(1000000000 + int(k)): names_map[str(1000000000 + int(k))]
                   for c in specials for k in [c.get("gid") if c.get("gid") not in (None, "") else c.get("fid")]
                   if k is not None and str(1000000000 + int(k)) in names_map}
    photo_keys = {str(i) for i in items} | {str(i) for i in mapped.values()}
    for c in short_names.values():
        if isinstance(c, dict):
            photo_keys.update(str(c[k]) for k in ("art", "ph") if c.get(k))
    portraits = {k: photos[k] for k in sorted(photo_keys) if k in photos}
    return {"updatedAt": read("trending.json", {}).get("updatedAt") or roster.get("updatedAt"),
            "cols": roster["cols"], "rows": rows, "renders": found, "none": checked,
            "bundle": 2, "newCards": {**new, "cards": chosen_new}, "legends": {**legends, "cards": chosen_legends},
            "cardIds": mapped, "cardNames": short_names, "portraits": portraits}


def main():
    out = build()
    if not out:
        print("home_cards: player list or card pictures missing, nothing written")
        return
    path = DATA / "home-cards.json"
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n"
    old = path.read_text(encoding="utf-8") if path.exists() else ""
    strip = lambda s: re.sub(r'"updatedAt":"[^"]*"', "", s)
    if strip(old) != strip(text):
        path.write_text(text, encoding="utf-8")
    print(f"home_cards: {len(out['rows'])} players, {len(out['renders'])} card pictures, {len(text) // 1024} KB")


if __name__ == "__main__":
    main()
