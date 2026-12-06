#!/usr/bin/env python3
"""Turn the City of Toronto's TTC GTFS zip into data/stops.json. Stdlib only.

    python3 scripts/build_data.py            # downloads the zip
    python3 scripts/build_data.py gtfs.zip   # uses a local copy
"""
import csv
import io
import json
import re
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path

GTFS_URL = (
    "https://ckan0.cf.opendata.inter.prod-toronto.ca/dataset/"
    "b811ead4-6eaf-4adb-8408-d389fb5a069c/resource/"
    "c920e221-7a1c-488b-8c5b-6d8cd4e85eaf/download/completegtfs.zip"
)
LIVE_ROUTES_URL = "https://retro.umoiq.com/service/publicJSONFeed?command=routeList&a=ttc"
OUT = Path(__file__).resolve().parent.parent / "data" / "stops.json"


def rows(archive, name):
    with archive.open(name) as raw:
        yield from csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig"))


def station_name(stop_name):
    """'King Station - Southbound Platform' -> 'King Station'."""
    return re.sub(r"\s*-\s*[^-]*(Platform|Subway)[^-]*$", "", stop_name).strip()


def build(zip_path, live_tags):
    with zipfile.ZipFile(zip_path) as z:
        routes = {r["route_id"]: r for r in rows(z, "routes.txt")}
        trip_route = {t["trip_id"]: t["route_id"] for t in rows(z, "trips.txt")}
        served = {}  # stop_id -> route short names
        for st in rows(z, "stop_times.txt"):
            short = routes[trip_route[st["trip_id"]]]["route_short_name"]
            served.setdefault(st["stop_id"], set()).add(short)

        # GTFS route_type 0 = streetcar / light rail, 1 = subway.
        rail_lines = {r["route_short_name"] for r in routes.values() if r["route_type"] in ("0", "1")}
        stops, rail = [], {}
        for s in rows(z, "stops.txt"):
            names = served.get(s["stop_id"])
            if not names or not s["stop_lat"]:
                continue
            point = [round(float(s["stop_lat"]), 5), round(float(s["stop_lon"]), 5)]
            live = sorted(names & live_tags)
            if live:
                stops.append([s["stop_code"], s["stop_name"], *point, live])
            # Rail with no live feed (subway, Lines 5 and 6) is listed as stations.
            no_live = {n for n in names - live_tags if n in rail_lines}
            if no_live and not live:
                name = station_name(s["stop_name"])
                station = rail.setdefault(name, [name, *point, set()])
                station[3] |= no_live

    info = {
        r["route_short_name"]: [r["route_long_name"], r["route_color"], r["route_text_color"]]
        for r in routes.values()
    }
    return {
        "routes": info,
        "stops": stops,
        "rail": [[n, lat, lon, sorted(lines)] for n, lat, lon, lines in rail.values()],
    }


def main():
    with urllib.request.urlopen(LIVE_ROUTES_URL, timeout=30) as resp:
        live_tags = {r["tag"] for r in json.load(resp)["route"]}
    if len(sys.argv) > 1:
        data = build(sys.argv[1], live_tags)
    else:
        with tempfile.NamedTemporaryFile(suffix=".zip") as tmp:
            with urllib.request.urlopen(GTFS_URL, timeout=300) as resp:
                tmp.write(resp.read())
            tmp.flush()
            data = build(tmp.name, live_tags)

    # Refuse to publish a broken feed.
    assert len(data["stops"]) > 7000, f"only {len(data['stops'])} stops"
    assert len(data["rail"]) > 60, f"only {len(data['rail'])} rail stations"
    assert any(s[0] == "15638" for s in data["stops"]), "known downtown stop missing"

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"{len(data['stops'])} stops, {len(data['rail'])} rail stations, "
          f"{OUT.stat().st_size // 1024} KB -> {OUT}")


if __name__ == "__main__":
    main()
