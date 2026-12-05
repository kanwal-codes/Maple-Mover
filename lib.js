// Pure logic, shared by the app and its tests.

export const DOWNTOWN = { lat: 43.6532, lon: -79.3832 };

export function distanceM(a, b) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}

// ponytail: straight-line distance at 80 m/min; real walking routes need a routing service.
export const walkMinutes = (metres) => Math.max(1, Math.round(metres / 80));

export function parseData({ routes, stops, rail }) {
  return {
    routes,
    stops: stops.map(([id, name, lat, lon, serves]) => ({ id, name, lat, lon, routes: serves })),
    rail: rail.map(([name, lat, lon, lines]) => ({ name, lat, lon, lines })),
  };
}

export function nearest(items, here, { radius = Infinity, limit = 10 } = {}) {
  return items
    .map((item) => ({ ...item, distance: distanceM(here, item) }))
    .filter((item) => item.distance <= radius)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);
}

// The feed returns a bare object where there is one item and an array where there are more.
const many = (value) => (value == null ? [] : [].concat(value));

export function parsePredictions(json) {
  return many(json.predictions).flatMap((route) =>
    many(route.direction).flatMap((direction) => {
      // "East - 504 King towards Broadview Station"
      const [heading, ...rest] = (direction.title ?? "").split(" - ");
      const detail = rest.join(" - ");
      const destination = detail.split(" towards ")[1] ?? detail;
      return many(direction.prediction).map((p) => ({
        route: route.routeTag,
        heading,
        destination,
        time: Number(p.epochTime),
        vehicle: p.vehicle,
      }));
    }),
  );
}

export const minutesLeft = (time, now) => Math.max(0, Math.floor((time - now) / 60000));

/**
 * results: [{ stop, predictions }] ordered nearest first.
 * Each route + heading is listed once, at the closest stop that has it coming.
 */
export function departures(results, now) {
  const taken = new Set();
  const board = [];
  for (const { stop, predictions } of results) {
    const services = new Map();
    for (const p of [...predictions].sort((a, b) => a.time - b.time)) {
      const key = `${p.route}|${p.heading}`;
      if (taken.has(key) || p.time < now - 30000) continue;
      if (!services.has(key)) {
        services.set(key, { key, route: p.route, heading: p.heading, destination: p.destination, times: [] });
      }
      const service = services.get(key);
      if (service.times.length < 3) service.times.push(p);
    }
    for (const key of services.keys()) taken.add(key);
    if (services.size) board.push({ stop, services: [...services.values()] });
  }
  return board;
}

const FILLER = /\b(street|st|avenue|ave|road|rd|boulevard|blvd|drive|dr|crescent|cres|parkway|pkwy|west|east|north|south|w|e|n|s)\b/g;
const simplify = (text) =>
  text.toLowerCase().replace(/['’.]/g, "").replace(FILLER, " ").replace(/[^a-z0-9]+/g, " ").trim();
const startsAs = (side, wanted) => side === wanted || side.startsWith(`${wanted} `);

/** Resolve "King and Yonge" from stop names, without calling a geocoder. */
export function findIntersection(stops, query, near = DOWNTOWN) {
  const wanted = query.split(/\s+(?:and|at)\s+|\s*[&/@]\s*/i).map(simplify);
  if (wanted.length !== 2 || !wanted[0] || !wanted[1]) return null;
  const [a, b] = wanted;

  const hits = [];
  for (const stop of stops) {
    const sides = stop.name.split(" - ")[0].split(/ at /i).map(simplify);
    if (sides.length !== 2) continue;
    const [x, y] = sides;
    if ((startsAs(x, a) && startsAs(y, b)) || (startsAs(x, b) && startsAs(y, a))) {
      const exact = [x, y].filter((side) => side === a || side === b).length;
      hits.push({ ...stop, exact });
    }
  }
  if (!hits.length) return null;

  // ponytail: when a name pair exists twice in the city, the one nearest `near` wins.
  const best = Math.max(...hits.map((h) => h.exact));
  const [first] = nearest(hits.filter((h) => h.exact === best), near, { limit: 1 });
  const corner = hits.filter((h) => distanceM(first, h) < 250);
  const mean = (key) => corner.reduce((sum, h) => sum + h[key], 0) / corner.length;
  return { lat: mean("lat"), lon: mean("lon"), label: first.name.split(" - ")[0] };
}
