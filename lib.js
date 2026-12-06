// Pure logic, shared by the app and its tests.

export const DOWNTOWN = { lat: 43.6532, lon: -79.3832 };

export function distanceM(a, b) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}

// Backup for when street-routed times aren't in. Streets run about 1.3 times the straight line;
// against 256 routed walks this was 2 or more minutes short for 5%.
export const walkMinutes = (metres) => Math.max(1, Math.ceil((metres * 1.3) / 70));

export const placeKey = ({ lat, lon }) => `${lat},${lon}`;

/** Transitous one-to-many: one answer per place asked, empty where it found no way. Minutes round up. */
export const parseWalks = (json, places) =>
  new Map(places.flatMap((place, i) => (json[i]?.duration >= 0 ? [[placeKey(place), Math.max(1, Math.ceil(json[i].duration / 60))]] : [])));

// "504 King towards Broadview Station" -> "Broadview Station". The feed also writes "Towards", or leaves it out.
const destinationOf = (text) => {
  const [, towards] = text.split(/ towards /i);
  return (towards ?? text.replace(/^\d+[a-z]?\s+/i, "")).replace(/\s*\(.*\)\s*$/, "");
};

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

/** With `now`, times are counted from the feed's own countdown, so a phone with a wrong clock still reads right. */
export function parsePredictions(json, now) {
  return many(json.predictions).flatMap((route) =>
    many(route.direction).flatMap((direction) => {
      // "East - 504 King towards Broadview Station"
      const [heading, ...rest] = (direction.title ?? "").split(" - ");
      const destination = destinationOf(rest.join(" - "));
      return many(direction.prediction).map((p) => ({
        route: route.routeTag,
        heading,
        destination,
        time: now && p.seconds != null ? now + Number(p.seconds) * 1000 : Number(p.epochTime),
        vehicle: p.vehicle,
        title: direction.title,
        departs: p.isDeparture === "true",
        dirTag: p.dirTag,
        // The vehicle takes a break at a terminal before it gets here, so the time may slip.
        slips: p.affectedByLayover === "true",
      }));
    }),
  );
}

/** 115 -> "1 h 55 min". */
export const duration = (minutes) =>
  minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`;

export const minutesLeft = (time, now) => Math.max(0, Math.floor((time - now) / 60000));

/**
 * results: [{ stop, predictions }] ordered nearest first.
 * Each route + heading + destination is listed once, at the closest stop that has it coming,
 * so two branches of a route never share one row.
 */
export const stationIn = (text) => /^(.*?) (?:station|stn)\b/i.exec(text ?? "")?.[1].toLowerCase();
/** A vehicle pulling into the station it's named for: there is nothing to board. */
const endsHere = (p, stop) => !p.departs && stationIn(p.destination) !== undefined && stationIn(p.destination) === stationIn(stop.name);

export function departures(results, now) {
  const taken = new Set();
  const board = [];
  for (const { stop, predictions } of results) {
    const services = new Map();
    for (const p of [...predictions].sort((a, b) => a.time - b.time)) {
      const key = `${p.route}|${p.heading}|${p.destination}`;
      if (taken.has(key) || p.time < now - 30000 || endsHere(p, stop)) continue;
      if (!services.has(key)) {
        services.set(key, { key, route: p.route, heading: p.heading, destination: p.destination, times: [] });
      }
      const service = services.get(key);
      if (service.times.length < 6) service.times.push(p); // cards show 3, a line's own screen all 6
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

/** Can you still make it? `mins` are minutes until each vehicle, soonest first. */
export function leaveBy(mins, walk) {
  const first = mins.findIndex((m) => m >= walk);
  if (first < 0) return { missed: mins, ride: [], wait: null };
  return { missed: mins.slice(0, first), ride: mins.slice(first), wait: mins[first] - walk };
}

// Edges of the TTC stop network.
export const insideToronto = ({ lat, lon }) => lat > 43.58 && lat < 43.92 && lon > -79.66 && lon < -79.11;

const STREET_TYPE = / (St|Ave|Rd|Blvd|Dr|Cres|Pkwy)\.?( (East|West|North|South))?$/i;

/** "King St West at Yonge St East Side - King Station" -> { name: "King at Yonge", side: "east side" } */
export function stopLabel(full) {
  let base = full.split(" - ")[0].trim();
  const side = base.match(/ (North|South|East|West) Side$/i);
  if (side) base = base.slice(0, side.index);
  const name = base.split(/ at /i).map((part) => part.replace(STREET_TYPE, "")).join(" at ");
  return { name: name.replace(/ Station$/, " station"), side: side ? `${side[1].toLowerCase()} side` : "" };
}

// The live feed and trip planner use the TTC's published colours; these are darkened to keep text readable.
const SHADE = { ED1C24: "#cf101a", "00A651": "#00753b", D5C82B: "#d5c82b", B300B3: "#a300a3" };

const DEPTH = { near: 1, stop: 2, plan: 2, ride: 3, options: 3, steps: 4 };
/** Which way a screen comes in: 1 from the right (going deeper), -1 from the left (going back), 0 otherwise. */
export const slideWay = (from, to) => (DEPTH[from] && DEPTH[to] ? Math.sign(DEPTH[to] - DEPTH[from]) : 0);

// Colours come from feeds and end up in style attributes: anything but six hex digits is replaced.
const hex = (value, fallback) => (/^[0-9a-f]{6}$/i.test(value) ? value : fallback);

export function routeColours(colour, text) {
  const bg = hex(colour, "ED1C24");
  const key = bg.toUpperCase();
  return { bg: SHADE[key] ?? `#${bg}`, fg: key === "D5C82B" ? "#111318" : `#${hex(text, "FFFFFF")}` };
}

const torontoTime = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function clock(time) {
  const parts = Object.fromEntries(torontoTime.formatToParts(new Date(time)).map((p) => [p.type, p.value]));
  return `${parts.hour}:${parts.minute}`;
}

/** Route shapes: separate pieces, to be drawn separately. */
export const parseRoutePaths = (json) =>
  many(json.route?.path).map((path) => many(path.point).map((p) => [Number(p.lon), Number(p.lat)]));

export const parseRouteStops = (json) => ({
  stops: new Map(many(json.route?.stop).map((s) => [s.tag, { tag: s.tag, id: s.stopId, name: s.title }])),
  directions: many(json.route?.direction).map((d) => ({ tag: d.tag, title: d.title, tags: many(d.stop).map((s) => s.tag) })),
});

/** The stops a predicted trip calls at after `stopId`. Matched by title too: the feed's two direction tags don't always agree. */
export function stopsAfter(route, stopId, { dirTag, title }) {
  const matches = [...route.directions.filter((d) => d.tag === dirTag), ...route.directions.filter((d) => d.title === title)];
  for (const { tags } of matches) {
    const i = tags.findIndex((tag) => route.stops.get(tag)?.id === stopId);
    if (i >= 0) return tags.slice(i + 1).map((tag) => route.stops.get(tag)).filter(Boolean);
  }
  return [];
}

/** When one vehicle reaches each stop, from a reply covering many stops: Map of stop tag to time. */
export const parseCalls = (json, vehicle, from, now) =>
  new Map(many(json.predictions).flatMap((stop) => {
    const times = parsePredictions({ predictions: stop }, now).filter((p) => p.vehicle === vehicle && p.time > from - 30000).map((p) => p.time);
    return times.length ? [[stop.stopTag, Math.min(...times)]] : [];
  }));

/** `seen` is when the vehicle last reported where it was. */
export const parseVehicles = (json, now) =>
  many(json.vehicle).map((v) => ({ id: v.id, route: v.routeTag, lat: Number(v.lat), lon: Number(v.lon), seen: now - Number(v.secsSinceReport ?? 0) * 1000 }));

/** Whole minutes since a vehicle reported, once that is long enough that its dot can't be trusted. */
export const staleMinutes = (seen, now) => (now - seen > 90000 ? Math.round((now - seen) / 60000) : 0);

/** Encoded polyline -> [lon, lat] pairs. */
export function decodeLine(text, precision) {
  const out = [];
  let i = 0;
  let lat = 0;
  let lon = 0;
  const next = () => {
    let shift = 0;
    let result = 0;
    let byte;
    do {
      byte = text.charCodeAt(i++) - 63;
      result |= (byte & 31) << shift;
      shift += 5;
    } while (byte >= 32);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (i < text.length) {
    lat += next();
    lon += next();
    out.push([lon / 10 ** precision, lat / 10 ** precision]);
  }
  return out;
}

const minutesBetween = (a, b) => Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 60000));
const placeName = (place) => (place.name === "START" || place.name === "END" ? "" : stopLabel(place.name).name);

/** One Transitous (MOTIS) itinerary, reduced to what the screens show. */
export function parseTrip(itinerary) {
  const legs = itinerary.legs.map((leg) => {
    const base = {
      start: Date.parse(leg.startTime),
      end: Date.parse(leg.endTime),
      minutes: minutesBetween(leg.startTime, leg.endTime),
      from: placeName(leg.from),
      to: placeName(leg.to),
      line: decodeLine(leg.legGeometry.points, leg.legGeometry.precision),
    };
    if (leg.mode === "WALK") return { ...base, walk: true };
    const agency = leg.agencyName && leg.agencyName !== "TTC" ? leg.agencyName : "";
    // GO headsigns read "Union Station GO 13:20 - Oshawa GO 14:23": only the far end is wanted.
    const headsign = agency ? (leg.headsign ?? "").split(" - ").pop().replace(/\s*\d{1,2}:\d{2}$/, "") : leg.headsign ?? "";
    const short = leg.routeShortName ?? leg.displayName ?? "";
    return {
      ...base,
      walk: false,
      agency,
      route: agency === "GO Transit" ? `GO ${short}` : short,
      colours: routeColours(leg.routeColor, leg.routeTextColor),
      toward: destinationOf(headsign).replace(/ Station$/, ""),
      stops: (leg.intermediateStops?.length ?? 0) + 1,
      via: (leg.intermediateStops ?? []).map((stop) => ({ name: placeName({ name: stop.name ?? "" }), time: Date.parse(stop.arrival ?? stop.departure ?? "") || null })),
      live: Boolean(leg.realTime),
    };
  });
  const rides = legs.filter((leg) => !leg.walk);
  return {
    start: Date.parse(itinerary.startTime),
    end: Date.parse(itinerary.endTime),
    minutes: minutesBetween(itinerary.startTime, itinerary.endTime),
    changes: Math.max(0, rides.length - 1),
    live: rides.some((leg) => leg.live),
    legs,
  };
}

/** Pixel offsets for the boarding labels on a trip map. Each reads towards the trip's middle, so it stays on
 *  screen; on each side the northernmost lifts and the southernmost drops, clear of each other and the end. */
export function tagOffsets(boards, texts, route) {
  const lons = route.map((p) => p[0]);
  const middle = (Math.min(...lons) + Math.max(...lons)) / 2;
  const side = (p) => (p[0] < middle ? 1 : -1);
  return boards.map((at, i) => {
    const lats = [...boards, route.at(-1)].filter((p) => side(p) === side(at)).map((p) => p[1]);
    const lift = lats.length < 2 ? 0 : at[1] === Math.max(...lats) ? -14 : at[1] === Math.min(...lats) ? 14 : 0;
    return [side(at) * (22 + texts[i].length * 3.5), lift];
  });
}
