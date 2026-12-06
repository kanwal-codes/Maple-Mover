// The map: OpenFreeMap tiles restyled to match the app, plus whatever the current screen draws on top.
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const HIDDEN = /natural_earth|park_outline|wetland|aeroway|tunnel|boundary|shield|label_|airport|one_way|building-3d|path|service_track|hatching|area_pattern|poi_transit|poi_r20|water_name_point/;
const PARKS = /^(park|landcover_wood|landcover_grass|landuse_pitch|landuse_track|landuse_cemetery)$/;
const LIGHT = { bg: "#f1f1ed", water: "#a6d1f4", park: "#c6e8c0", bld: "#e3e1db", road: "#ffffff", casing: "#d3d5d2", hw: "#ffdf8a", hwc: "#e6bd56", rail: "#bfc2c7", label: "#565c66", halo: "#ffffff" };
const VEHICLE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="14" height="13" rx="3"/><path d="M5 11h14M9 2h6M12 2v3M8 22l2-4M16 22l-2-4"/></svg>';
const STOP = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10h14M8 21l1.5-4M16 21l-1.5-4"/></svg>';

function restyle(base, c) {
  const style = structuredClone(base);
  style.layers = style.layers.filter((l) => !HIDDEN.test(l.id));
  for (const layer of style.layers) {
    const paint = (layer.paint ??= {});
    const id = layer.id;
    if (id === "background") paint["background-color"] = c.bg;
    else if (/^water(way_(river|other))?$/.test(id)) paint[layer.type === "fill" ? "fill-color" : "line-color"] = c.water;
    else if (PARKS.test(id)) Object.assign(paint, { "fill-color": c.park, "fill-opacity": 1 });
    else if (/^land(use|cover)_/.test(id)) paint["fill-color"] = c.bg;
    else if (id === "building") {
      Object.assign(paint, { "fill-color": c.bld, "fill-opacity": 1 });
      delete paint["fill-outline-color"];
      delete layer.maxzoom;
    } else if (/rail/.test(id)) Object.assign(paint, { "line-color": c.rail, "line-opacity": 0.7 });
    else if (layer.type === "line" && /^(road|bridge)_/.test(id)) {
      const big = /motorway|trunk_primary/.test(id);
      paint["line-color"] = /casing/.test(id) ? (big ? c.hwc : c.casing) : big ? c.hw : c.road;
    } else if (layer.type === "symbol") {
      if (id.startsWith("poi_")) {
        layer.filter = ["all", layer.filter, ["match", ["get", "class"], ["park", "museum", "attraction", "theatre", "library", "town_hall"], true, false]];
      }
      Object.assign(paint, { "text-color": c.label, "text-halo-color": c.halo, "text-halo-width": 1.5 });
    }
  }
  return style;
}

const collection = (features) => ({ type: "FeatureCollection", features });
const feature = (type, coordinates, properties = {}) => ({ type: "Feature", properties, geometry: { type, coordinates } });

function element(marker) {
  const outer = document.createElement(marker.href ? "a" : "div");
  const inner = marker.href ? outer : outer.appendChild(document.createElement("div"));
  inner.className = `m-${marker.kind}${marker.finding ? " finding" : ""}${marker.old ? " old" : ""}`;
  if (marker.href) {
    outer.href = marker.href;
    outer.setAttribute("aria-label", marker.label);
  }
  if (marker.kind === "pin") inner.innerHTML = STOP;
  if (marker.kind === "car") {
    inner.style.background = marker.colour;
    inner.innerHTML = VEHICLE;
    inner.append(marker.text);
    const eta = document.createElement("i");
    eta.textContent = marker.eta;
    inner.append(eta);
  }
  if (marker.kind === "station") {
    const line = document.createElement("b");
    line.textContent = marker.line;
    inner.append(line, marker.text);
  }
  if (marker.kind === "eta" || marker.kind === "tag") inner.textContent = marker.text;
  return outer;
}

export async function createMap(container, centre) {
  const base = await fetch(STYLE_URL).then((r) => {
    if (!r.ok) throw new Error(`map style ${r.status}`);
    return r.json();
  });
  const map = new maplibregl.Map({
    container,
    style: restyle(base, LIGHT),
    center: [centre.lon, centre.lat],
    zoom: 14.5,
    attributionControl: false,
    dragRotate: false,
    pitchWithRotate: false,
  });
  map.touchZoomRotate.disableRotation();

  let scene = { markers: [], lines: [] };
  let drawn = [];
  let cameraKey = "";
  let cameraWidth = 0;

  function addLayers() {
    if (map.getSource("routes")) return;
    for (const id of ["routes", "walk", "gaps"]) map.addSource(id, { type: "geojson", data: collection([]) });
    const names = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
    const round = { "line-cap": "round", "line-join": "round" };
    map.addLayer({ id: "route-casing", type: "line", source: "routes", layout: round, paint: { "line-color": LIGHT.halo, "line-width": 9 } }, names);
    map.addLayer({ id: "route", type: "line", source: "routes", layout: round, paint: { "line-color": ["get", "colour"], "line-width": 5 } }, names);
    map.addLayer({ id: "walk", type: "line", source: "walk", layout: round, paint: { "line-color": "#1a6cf0", "line-width": 5, "line-dasharray": [0.1, 1.8] } });
    // Invisible boxes under the markers, so street names move out from under them.
    if (!map.hasImage("gap")) map.addImage("gap", new ImageData(44, 44));
    map.addLayer({ id: "gaps", type: "symbol", source: "gaps", layout: { "icon-image": "gap", "icon-allow-overlap": true } });
  }

  function paint() {
    if (!map.getSource("routes")) return;
    map.getSource("routes").setData(collection(scene.lines.filter((l) => !l.walk).map((l) => feature("LineString", l.coords, { colour: l.colour }))));
    map.getSource("walk").setData(collection(scene.lines.filter((l) => l.walk).map((l) => feature("LineString", l.coords))));
    map.getSource("gaps").setData(collection(scene.markers.map((m) => feature("Point", m.at))));
  }

  map.on("style.load", () => {
    addLayers();
    paint();
  });

  return {
    /** next: { key, markers, lines, points?: [[lon,lat]], zoom? }. The camera moves only when `key` or the map's width changes. */
    show(next, padding) {
      scene = next;
      paint();
      for (const marker of drawn) marker.remove();
      drawn = next.markers.map((m) => new maplibregl.Marker({ element: element(m), offset: m.offset ?? [0, 0] }).setLngLat(m.at).addTo(map));
      // A new width (rotation, window resize) needs a new camera: the side panel and sheet pad it differently.
      const key = `${next.key} ${container.clientWidth}`;
      if (key === cameraKey || !next.points?.length) return;
      cameraKey = key;
      // After a resize the camera jumps: an animation started mid-resize can be cut off where it began.
      const duration = container.clientWidth === cameraWidth ? 600 : 0;
      cameraWidth = container.clientWidth;
      map.resize(); // MapLibre notices a resize a moment later; the camera is worked out now
      if (next.points.length === 1) {
        map.easeTo({ center: next.points[0], zoom: next.zoom ?? 15.7, padding, duration });
        return;
      }
      const bounds = next.points.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(next.points[0], next.points[0]));
      map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
      map.fitBounds(bounds, { padding, maxZoom: 16.3, duration });
    },
  };
}
