"""Simplify the Brighton Overpass extract into src/world/brighton.json.

Source dumps (not committed): /tmp/osm/brighton.json and /tmp/osm/extra.json.
Query those from Overpass, then run: python3 scripts/build-brighton.py
"""

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAP_W, MAP_H = 110, 78
TC_LAT, TC_LON = 43.1267829, -77.5652841
TC_X, TC_Y = 62.0, 22.0
METERS = 64.0
LON_M = 111320 * math.cos(math.radians(43.12))
LAT_M = 111320
REGIONS = [
    (46, 32, 18, 14),
    (22, 30, 20, 16),
    (44, 6, 22, 18),
    (6, 14, 18, 14),
    (70, 30, 18, 14),
    (78, 8, 20, 16),
    (8, 52, 18, 14),
    (44, 56, 20, 14),
    (74, 54, 20, 14),
]
SKIP_SHOP = {"alcohol", "tattoo", "herbalist", "massage", "tobacco", "e-cigarette", "lottery"}
# Public-school names verified on the web when OSM only labels the campus.
VERIFIED_SCHOOLS = [
    ("Brighton High School", 43.1235596, -77.5660506),
    ("Twelve Corners Middle School", 43.1254757, -77.5650463),
]


def project(lat: float, lon: float) -> tuple[float, float]:
    return (TC_X + (lon - TC_LON) * LON_M / METERS, TC_Y + (TC_LAT - lat) * LAT_M / METERS)


def on_map(x: float, y: float, pad: float = 1.5) -> bool:
    return pad <= x < MAP_W - pad and pad <= y < MAP_H - pad


def rdp(pts: list[tuple[float, float]], eps: float) -> list[tuple[float, float]]:
    if len(pts) < 3:
        return pts

    def dist(p, a, b):
        ax, ay = a
        bx, by = b
        px, py = p
        dx, dy = bx - ax, by - ay
        if dx == 0 and dy == 0:
            return math.hypot(px - ax, py - ay)
        t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
        return math.hypot(px - (ax + t * dx), py - (ay + t * dy))

    end = len(pts) - 1
    index, best = 0, 0.0
    for i in range(1, end):
        gap = dist(pts[i], pts[0], pts[end])
        if gap > best:
            best, index = gap, i
    if best > eps:
        return rdp(pts[: index + 1], eps)[:-1] + rdp(pts[index:], eps)
    return [pts[0], pts[end]]


def geom_of(el: dict) -> list[tuple[float, float]]:
    if el["type"] == "node":
        return [project(el["lat"], el["lon"])]
    return [project(p["lat"], p["lon"]) for p in el.get("geometry") or []]


def in_region(x: float, y: float) -> bool:
    for rx, ry, rw, rh in REGIONS:
        if rx + 1 < x < rx + rw - 1 and ry + 1 < y < ry + rh - 1:
            return True
    return False


def round_pts(pts: list[tuple[float, float]]) -> list[list[float]]:
    return [[round(x, 2), round(y, 2)] for x, y in pts]


def main() -> None:
    elements = json.loads(Path("/tmp/osm/brighton.json").read_text())["elements"]
    extra_path = Path("/tmp/osm/extra.json")
    if extra_path.exists():
        elements = elements + json.loads(extra_path.read_text())["elements"]

    roads = []
    waters = []
    parks = []
    places = []
    shops = []
    woods = []
    meadows = []
    for el in elements:
        tags = el.get("tags") or {}
        pts = geom_of(el)
        if not pts:
            continue
        name = tags.get("name") or ""
        highway = tags.get("highway")
        if highway and highway != "service" and len(pts) >= 2:
            if highway in ("motorway", "trunk", "primary"):
                rank = 2
            elif highway in ("secondary", "tertiary"):
                rank = 1
            elif highway in ("cycleway", "path", "footway") and "canal" in name.lower():
                rank = 3
            elif highway in ("cycleway", "path", "footway"):
                continue
            else:
                rank = 0
            simple = rdp(pts, 0.35 if rank else 0.5)
            if any(on_map(x, y, -1) for x, y in simple):
                roads.append({"n": name, "r": rank, "p": round_pts(simple)})
        if tags.get("natural") == "water" or tags.get("waterway") in ("canal", "river"):
            simple = rdp(pts, 0.45)
            if len(simple) >= 3 and any(on_map(x, y, -1) for x, y in simple):
                waters.append({"n": name, "k": tags.get("waterway") or "water", "p": round_pts(simple)})
        if tags.get("leisure") in ("park", "nature_reserve", "garden"):
            simple = rdp(pts, 0.5)
            if len(simple) >= 3 and any(on_map(x, y, 0) for x, y in simple):
                parks.append({"n": name, "p": round_pts(simple)})
        if tags.get("landuse") == "forest" or tags.get("natural") == "wood":
            simple = rdp(pts, 0.55)
            if len(simple) >= 3 and any(on_map(x, y, 0) for x, y in simple):
                woods.append(round_pts(simple))
        if tags.get("landuse") in ("farmland", "meadow"):
            simple = rdp(pts, 0.55)
            if len(simple) >= 3 and any(on_map(x, y, 0) for x, y in simple):
                meadows.append(round_pts(simple))
        if tags.get("amenity") in ("school", "library", "townhall") and name and name not in ("Media Center", "Brighton Central Schools"):
            cx = sum(p[0] for p in pts) / len(pts)
            cy = sum(p[1] for p in pts) / len(pts)
            if on_map(cx, cy, -1):
                places.append({"n": name, "k": tags["amenity"], "x": round(cx, 2), "y": round(cy, 2)})
        kind = tags.get("shop") or tags.get("amenity")
        if (
            name
            and kind
            and kind not in SKIP_SHOP
            and kind not in ("school", "library", "townhall", "parking", "fuel", "place_of_worship", "fountain", "bench", "toilets", "shelter", "post_box", "waste_basket", "bicycle_parking", "car_sharing", "parking_space")
            and el["type"] in ("node", "way")
        ):
            cx = sum(p[0] for p in pts) / len(pts)
            cy = sum(p[1] for p in pts) / len(pts)
            if on_map(cx, cy, 0):
                shops.append({"n": name, "k": kind, "x": round(cx, 2), "y": round(cy, 2)})

    for school_name, lat, lon in VERIFIED_SCHOOLS:
        x, y = project(lat, lon)
        if on_map(x, y, -1):
            places.append({"n": school_name, "k": "school", "x": round(x, 2), "y": round(y, 2)})

    deduped = []
    for shop in shops:
        if any(shop["n"] == other["n"] and math.hypot(shop["x"] - other["x"], shop["y"] - other["y"]) < 0.8 for other in deduped):
            continue
        deduped.append(shop)
    shops = deduped

    blocked = [["grass" for _ in range(MAP_W)] for _ in range(MAP_H)]
    for park in parks:
        fill_poly(blocked, park["p"], "park")
    for water in waters:
        if water["k"] == "canal" or water["k"] == "water":
            fill_poly(blocked, water["p"], "water")
    for road in roads:
        width = {2: 0.9, 1: 0.65, 0: 0.42, 3: 0.3}[road["r"]]
        stamp_line(blocked, road["p"], width, "trail" if road["r"] == 3 else "road")

    houses = []
    for road in roads:
        if road["r"] != 0 or len(road["p"]) < 2:
            continue
        houses.extend(lots_along(road["p"], blocked))
    houses.sort(key=lambda row: (row[0] - TC_X) ** 2 + (row[1] - TC_Y) ** 2)
    houses = houses[:140]

    cabins = []
    for poly in woods:
        cabins.extend(samples_in(poly, blocked, limit=3))
    for water in waters:
        if water["n"] in ("Highland Reservoir", "Chelmsford Pond", "Song Bird Pond") or water["k"] == "canal":
            cabins.extend(samples_in(water["p"], blocked, limit=2, edge=True))
    # Prefer a wooded cabin the player can actually walk to from Twelve Corners.
    cabins.sort(key=lambda row: (row[0] - TC_X) ** 2 + (row[1] - TC_Y) ** 2)
    seen = []
    for cabin in cabins:
        if any(math.hypot(cabin[0] - other[0], cabin[1] - other[1]) < 3 for other in seen):
            continue
        if math.hypot(cabin[0] - TC_X, cabin[1] - TC_Y) < 5:
            continue
        seen.append(cabin)
    cabins = seen[:16]
    if not cabins:
        cabins = [[round(TC_X - 8, 2), round(TC_Y + 6, 2), 0]]
    player = cabins[0]

    barns = []
    for poly in meadows:
        barns.extend(samples_in(poly, blocked, limit=2))
    barns = barns[:4]

    labels = [{"n": "Twelve Corners", "k": "place", "x": TC_X, "y": TC_Y}]
    longest: dict[str, tuple[float, list[float]]] = {}
    for road in roads:
        if not road["n"] or road["r"] == 0 and len(road["p"]) < 4:
            continue
        if road["r"] == 0 and road["n"] not in ("Clover Street", "Edgewood Avenue", "Allens Creek Road", "Lac de Ville Boulevard"):
            if road["r"] == 0:
                continue
        length = sum(math.hypot(road["p"][i][0] - road["p"][i - 1][0], road["p"][i][1] - road["p"][i - 1][1]) for i in range(1, len(road["p"])))
        mid = road["p"][len(road["p"]) // 2]
        prev = longest.get(road["n"])
        if not prev or length > prev[0]:
            longest[road["n"]] = (length, mid)
    for name, (_length, mid) in longest.items():
        if on_map(mid[0], mid[1], 0):
            labels.append({"n": name, "k": "trail" if "Canalway" in name or "Canal" == name else "street", "x": mid[0], "y": mid[1]})
    for place in places:
        labels.append({"n": place["n"], "k": place["k"], "x": place["x"], "y": place["y"]})
    for park in parks:
        if not park["n"]:
            continue
        cx = sum(p[0] for p in park["p"]) / len(park["p"])
        cy = sum(p[1] for p in park["p"]) / len(park["p"])
        if on_map(cx, cy, 0):
            labels.append({"n": park["n"], "k": "park", "x": round(cx, 2), "y": round(cy, 2)})
    for water in waters:
        if not water["n"]:
            continue
        cx = sum(p[0] for p in water["p"]) / len(water["p"])
        cy = sum(p[1] for p in water["p"]) / len(water["p"])
        if on_map(cx, cy, -2):
            labels.append({"n": water["n"], "k": "water", "x": round(cx, 2), "y": round(cy, 2)})

    payload = {
        "credit": "© OpenStreetMap contributors (ODbL)",
        "center": {"n": "Twelve Corners", "x": TC_X, "y": TC_Y},
        "cabin": {"x": player[0], "y": player[1], "yaw": player[2] if len(player) > 2 else 0},
        "roads": roads,
        "water": waters,
        "parks": parks,
        "places": places,
        "shops": shops,
        "houses": houses,
        "cabins": cabins[1:],
        "barns": barns,
        "labels": labels,
    }
    out = ROOT / "src" / "world" / "brighton.json"
    out.write_text(json.dumps(payload, separators=(",", ":")))
    print("wrote", out, "bytes", out.stat().st_size)
    print("roads", len(roads), "shops", len(shops), "houses", len(houses), "cabins", len(cabins), "barns", len(barns), "places", len(places))
    print("player cabin", player)
    print("streets", sorted({r["n"] for r in roads if r["n"] and r["r"] >= 1}))


def fill_poly(grid: list[list[str]], pts: list[list[float]], tile: str) -> None:
    if len(pts) < 3:
        return
    ys = [p[1] for p in pts]
    for y in range(max(2, int(min(ys))), min(MAP_H - 2, int(max(ys)) + 1)):
        spans = []
        for i in range(len(pts)):
            x1, y1 = pts[i]
            x2, y2 = pts[(i + 1) % len(pts)]
            if (y1 <= y < y2) or (y2 <= y < y1):
                if y2 == y1:
                    continue
                spans.append(x1 + (y - y1) * (x2 - x1) / (y2 - y1))
        spans.sort()
        for i in range(0, len(spans) - 1, 2):
            for x in range(max(2, int(spans[i])), min(MAP_W - 2, int(spans[i + 1]) + 1)):
                grid[y][x] = tile


def stamp_line(grid: list[list[str]], pts: list[list[float]], radius: float, tile: str) -> None:
    for i in range(1, len(pts)):
        x1, y1 = pts[i - 1]
        x2, y2 = pts[i]
        steps = max(1, int(math.hypot(x2 - x1, y2 - y1) * 3))
        for step in range(steps + 1):
            t = step / steps
            stamp(grid, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, radius, tile)


def stamp(grid: list[list[str]], x: float, y: float, radius: float, tile: str) -> None:
    r2 = radius * radius
    for iy in range(max(2, int(y - radius)), min(MAP_H - 2, int(y + radius) + 1)):
        for ix in range(max(2, int(x - radius)), min(MAP_W - 2, int(x + radius) + 1)):
            if (ix + 0.5 - x) ** 2 + (iy + 0.5 - y) ** 2 <= r2:
                if tile == "road" and grid[iy][ix] == "water":
                    grid[iy][ix] = "bridge"
                elif grid[iy][ix] != "water" or tile == "water":
                    grid[iy][ix] = tile


def lots_along(pts: list[list[float]], grid: list[list[str]]) -> list[list[float]]:
    lots = []
    for i in range(1, len(pts)):
        x1, y1 = pts[i - 1]
        x2, y2 = pts[i]
        length = math.hypot(x2 - x1, y2 - y1)
        if length < 0.8:
            continue
        dx, dy = (x2 - x1) / length, (y2 - y1) / length
        px, py = -dy, dx
        steps = max(1, int(length / 1.7))
        for step in range(steps):
            t = (step + 0.5) / steps
            cx, cy = x1 + (x2 - x1) * t, y1 + (y2 - y1) * t
            for side in (-1, 1):
                hx, hy = cx + px * 1.35 * side, cy + py * 1.35 * side
                ix, iy = int(hx), int(hy)
                if not on_map(hx, hy, 2):
                    continue
                if grid[iy][ix] != "grass" or in_region(hx, hy):
                    continue
                yaw = math.atan2(dx, dy)
                color = (int(hx * 13 + hy * 7) % 7)
                style = (int(hx * 3 + hy) % 3)
                lots.append([round(hx, 2), round(hy, 2), round(yaw, 2), style, color])
                grid[iy][ix] = "yard"
    return lots


def samples_in(pts: list[list[float]], grid: list[list[str]], limit: int, edge: bool = False) -> list[list[float]]:
    if len(pts) < 3:
        return []
    found = []
    cx = sum(p[0] for p in pts) / len(pts)
    cy = sum(p[1] for p in pts) / len(pts)
    seeds = [(cx, cy)]
    if edge:
        seeds = [((pts[i][0] + cx) / 2, (pts[i][1] + cy) / 2) for i in range(0, len(pts), max(1, len(pts) // 4))]
    for x, y in seeds:
        ix, iy = int(x), int(y)
        if not on_map(x, y, 2) or in_region(x, y):
            continue
        if grid[iy][ix] in ("water", "road", "bridge"):
            continue
        found.append([round(x, 2), round(y, 2), 0])
        grid[iy][ix] = "yard"
        if len(found) >= limit:
            break
    return found


if __name__ == "__main__":
    main()
