"""Pull Town of Brighton footprints from Overpass and bake src/world/brighton.json.

No runtime API calls. Run: python3 scripts/fetch-brighton.py
The game reads the static JSON this writes.
"""

from __future__ import annotations

import json
import math
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "world" / "brighton.json"
CACHE = Path("/tmp/osm/brighton-buildings.json")

TC_LAT, TC_LON = 43.1267829, -77.5652841
TC_X, TC_Y = 62.0, 22.0
MAP_W, MAP_H = 110, 78
# Meters per tile. Small enough that a real house is about as wide as the kid,
# large enough to cover Twelve Corners, Monroe Avenue, and the nearby schools.
METERS = 22.0
LON_M = 111320 * math.cos(math.radians(43.12))
LAT_M = 111320
OLD_METERS = 64.0
ENDPOINTS = [
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass-api.de/api/interpreter",
]
SKIP_KIND = {"alcohol", "tattoo", "herbalist", "massage", "tobacco", "e-cigarette", "lottery"}
ADULT_NAME = ("liquor", "tattoo", "cbd", "massage", "wine &")


def project(lat: float, lon: float) -> tuple[float, float]:
    return (TC_X + (lon - TC_LON) * LON_M / METERS, TC_Y + (TC_LAT - lat) * LAT_M / METERS)


def on_map(x: float, y: float, pad: float = 0.4) -> bool:
    return pad <= x < MAP_W - pad and pad <= y < MAP_H - pad


def bbox() -> tuple[float, float, float, float]:
    south = TC_LAT - (MAP_H - TC_Y) * METERS / LAT_M
    north = TC_LAT + TC_Y * METERS / LAT_M
    west = TC_LON - TC_X * METERS / LON_M
    east = TC_LON + (MAP_W - TC_X) * METERS / LON_M
    return south, west, north, east


def overpass(query: str) -> dict:
    data = query.encode()
    last = "no attempt"
    for attempt in range(6):
        url = ENDPOINTS[attempt % len(ENDPOINTS)]
        req = urllib.request.Request(url, data=data, headers={"User-Agent": "Bumblebop/1.0 educational town model"})
        try:
            with urllib.request.urlopen(req, timeout=120) as response:
                body = response.read()
            if body[:1] in (b"{", b"["):
                return json.loads(body)
            last = body[:180].decode("utf-8", "replace")
        except Exception as error:  # noqa: BLE001
            last = str(error)
        time.sleep(4 * (attempt + 1))
    raise SystemExit(f"Overpass failed: {last}")


def fetch_elements() -> list[dict]:
    south, west, north, east = bbox()
    # Four quadrants keep each request small enough for the public servers.
    mids = ((south + north) / 2, (west + east) / 2)
    boxes = [
        (south, west, mids[0], mids[1]),
        (south, mids[1], mids[0], east),
        (mids[0], west, north, mids[1]),
        (mids[0], mids[1], north, east),
    ]
    elements: list[dict] = []
    seen: set[tuple[str, int]] = set()
    for box in boxes:
        s, w, n, e = box
        query = f"""[out:json][timeout:80];
(
  way["building"]({s},{w},{n},{e});
  node["name"]["shop"]({s},{w},{n},{e});
  node["name"]["amenity"]({s},{w},{n},{e});
);
out geom;"""
        payload = overpass(query)
        for element in payload.get("elements", []):
            key = (element.get("type", ""), int(element.get("id", 0)))
            if key in seen:
                continue
            seen.add(key)
            elements.append(element)
        time.sleep(1)
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    CACHE.write_text(json.dumps({"elements": elements}))
    return elements


def ring_of(element: dict) -> list[tuple[float, float]]:
    geom = element.get("geometry") or []
    pts = []
    for point in geom:
        x, y = project(point["lat"], point["lon"])
        if pts and math.hypot(pts[-1][0] - x, pts[-1][1] - y) < 0.04:
            continue
        pts.append((x, y))
    if len(pts) >= 2 and math.hypot(pts[0][0] - pts[-1][0], pts[0][1] - pts[-1][1]) < 0.05:
        pts.pop()
    return pts


def area(pts: list[tuple[float, float]]) -> float:
    total = 0.0
    for i, (x1, y1) in enumerate(pts):
        x2, y2 = pts[(i + 1) % len(pts)]
        total += x1 * y2 - x2 * y1
    return abs(total) * 0.5 * METERS * METERS


def inside(x: float, y: float, pts: list[tuple[float, float]]) -> bool:
    hit = False
    j = len(pts) - 1
    for i, (xi, yi) in enumerate(pts):
        xj, yj = pts[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / ((yj - yi) or 1e-9) + xi):
            hit = not hit
        j = i
    return hit


def rescale_point(x: float, y: float) -> tuple[float, float]:
    scale = OLD_METERS / METERS
    return (TC_X + (x - TC_X) * scale, TC_Y + (y - TC_Y) * scale)


def rescale_line(points: list[list[float]]) -> list[list[float]]:
    out = []
    for x, y in points:
        nx, ny = rescale_point(x, y)
        out.append([round(nx, 2), round(ny, 2)])
    return out


def adult(name: str, kind: str) -> bool:
    if kind in SKIP_KIND:
        return True
    lower = name.lower()
    return any(word in lower for word in ADULT_NAME)


def main() -> None:
    if CACHE.exists() and __import__("os").environ.get("BRIGHTON_USE_CACHE") == "1":
        elements = json.loads(CACHE.read_text())["elements"]
    else:
        elements = fetch_elements()
    town = json.loads(OUT.read_text())
    nodes = []
    for element in elements:
        tags = element.get("tags") or {}
        if element.get("type") != "node":
            continue
        name = tags.get("name") or ""
        kind = tags.get("shop") or tags.get("amenity") or ""
        if not name or not kind or adult(name, kind):
            continue
        x, y = project(element["lat"], element["lon"])
        number = tags.get("addr:housenumber", "")
        street = tags.get("addr:street", "")
        nodes.append({"n": name, "k": kind, "x": x, "y": y, "addr": f"{number} {street}".strip()})

    buildings = []
    for element in elements:
        tags = element.get("tags") or {}
        if "building" not in tags:
            continue
        ring = ring_of(element)
        if len(ring) < 3:
            continue
        if not any(on_map(x, y, -2) for x, y in ring):
            continue
        if area(ring) < 18:
            continue
        cx = sum(p[0] for p in ring) / len(ring)
        cy = sum(p[1] for p in ring) / len(ring)
        if not on_map(cx, cy, -1):
            continue
        name = tags.get("name") or ""
        kind = tags.get("shop") or tags.get("amenity") or tags.get("building") or "yes"
        match = None
        if not name:
            for node in nodes:
                if math.hypot(node["x"] - cx, node["y"] - cy) > 1.4:
                    continue
                if inside(node["x"], node["y"], ring) or math.hypot(node["x"] - cx, node["y"] - cy) < 0.35:
                    match = node
                    break
        if match:
            name = match["n"]
            kind = match["k"]
        if adult(name, kind):
            continue
        level = tags.get("building:levels")
        try:
            stories = max(1, min(4, int(float(level)))) if level else 1
        except ValueError:
            stories = 1
        role = "house"
        if tags.get("amenity") in ("school", "library", "townhall") or tags.get("building") in ("school", "civic", "public"):
            role = "civic"
        elif name or tags.get("shop") or tags.get("building") in ("retail", "commercial", "supermarket"):
            role = "shop"
        buildings.append({
            "n": name,
            "k": kind,
            "role": role,
            "stories": stories,
            "p": [[round(x, 2), round(y, 2)] for x, y in ring],
        })

    def keep_line(points: list[list[float]]) -> bool:
        return any(on_map(x, y, -8) for x, y in points)

    town["scaleMetersPerTile"] = METERS
    town["bbox"] = {
        "south": round(bbox()[0], 5),
        "west": round(bbox()[1], 5),
        "north": round(bbox()[2], 5),
        "east": round(bbox()[3], 5),
    }
    town["roads"] = [
        {**road, "p": rescale_line(road["p"])}
        for road in town["roads"]
        if keep_line(rescale_line(road["p"]))
    ]
    town["water"] = [
        {**water, "p": rescale_line(water["p"])}
        for water in town["water"]
        if keep_line(rescale_line(water["p"]))
    ]
    town["parks"] = [
        {**park, "p": rescale_line(park["p"])}
        for park in town["parks"]
        if keep_line(rescale_line(park["p"]))
    ]
    places = []
    for place in town["places"]:
        x, y = rescale_point(place["x"], place["y"])
        if on_map(x, y, -1):
            places.append({**place, "x": round(x, 2), "y": round(y, 2)})
    town["places"] = places
    shops = []
    seen_shops: set[tuple[str, int, int]] = set()
    for shop in town["shops"]:
        x, y = rescale_point(shop["x"], shop["y"])
        if not on_map(x, y):
            continue
        if adult(shop["n"], shop.get("k", "")):
            continue
        key = (shop["n"], round(x), round(y))
        if key in seen_shops:
            continue
        seen_shops.add(key)
        addr = ""
        for node in nodes:
            if node["n"] == shop["n"] and math.hypot(node["x"] - x, node["y"] - y) < 1.2 and node["addr"]:
                addr = node["addr"]
                break
        row = {"n": shop["n"], "k": shop.get("k", "shop"), "x": round(x, 2), "y": round(y, 2)}
        if addr:
            row["addr"] = addr
        shops.append(row)
    town["shops"] = shops
    town["houses"] = []
    town["buildings"] = buildings
    labels = []
    for label in town["labels"]:
        x, y = rescale_point(label["x"], label["y"])
        if on_map(x, y, -6):
            labels.append({**label, "x": round(x, 2), "y": round(y, 2)})
    town["labels"] = labels
    cabin_x, cabin_y = rescale_point(town["cabin"]["x"], town["cabin"]["y"])
    if on_map(cabin_x, cabin_y):
        town["cabin"] = {**town["cabin"], "x": round(cabin_x, 2), "y": round(cabin_y, 2)}
    # Stand on the sidewalk just north of the Twelve Corners crossing.
    town["spawn"] = {"x": TC_X, "y": TC_Y - 1.15}
    OUT.write_text(json.dumps(town, separators=(",", ":")))
    named = sum(1 for building in buildings if building["n"])
    print(f"buildings {len(buildings)} named {named} shops {len(shops)} roads {len(town['roads'])}")
    print("bbox", town["bbox"])


if __name__ == "__main__":
    main()
