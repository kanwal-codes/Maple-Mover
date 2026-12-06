import {
  DOWNTOWN, clock, departures, duration, findIntersection, insideToronto, leaveBy, minutesLeft, nearest, parseData,
  parseCalls, parsePredictions, parseRoutePaths, parseRouteStops, parseTrip, parseVehicles, parseWalks, placeKey, routeColours, slideWay, staleMinutes,
  stationIn, stopLabel, stopsAfter, tagOffsets, walkMinutes,
} from "./lib.js";
import { createMap } from "./map.js";
import { glideSheet, holdSheet, play, snapshot, watchTaps } from "./motion.js";

const FEED = "https://retro.umoiq.com/service/publicJSONFeed?a=ttc&command=";
const SEARCH = "https://photon.komoot.io/api/?limit=6&lang=en&bbox=-79.66,43.58,-79.11,43.92&q="; // built for search-as-you-type, no key
const PLANNER = "https://api.transitous.org/api/v5/plan?numItineraries=3";
const WALKS = "https://api.transitous.org/api/v1/one-to-many?mode=WALK&max=1800&maxMatchingDistance=100&arriveBy=false";
const REACH = { radius: 700, limit: 80 }; // metres in a straight line; no stop has more than 73 within that
// The TTC publishes alerts, but not in a form a web page may read, so the app links to them.
const ALERTS = "https://www.ttc.ca/service-advisories";
const SAVED = { home: "Home", work: "Work" };
const CORNERS = ["King & Yonge", "Queen & Spadina", "Bloor & Bathurst"];
const IDEAS = [["Union Station", "Front Street West, Downtown"], ["Kensington Market", "Spadina Avenue, Downtown"], ["High Park", "Bloor Street West, West End"], ["Yorkdale", "Dufferin Street, North York"]];

const sheet = document.getElementById("sheet");
const view = document.getElementById("view");
const chrome_ = document.getElementById("chrome");

const state = {
  data: null,
  map: null,
  here: null, // { lat, lon, label, mine }
  locating: false,
  preds: new Map(), // stop code -> predictions
  fetchedAt: 0,
  sweptAt: 0, // when every stop in reach was last asked
  walks: new Map(), // place -> minutes along real streets, from where the rider is
  walksFor: null,
  allLines: false, // a busy corner has 30 lines or more; the soonest dozen show first
  allStops: false,
  failed: false,
  generation: 0,
  vehicles: new Map(), // route -> vehicles
  paths: new Map(), // route -> shape pieces
  stopLists: new Map(), // route -> its stops in order
  calls: null, // when the watched vehicle reaches the stops after yours
  find: { text: "", results: null, message: "", busy: false },
  plan: { from: null, fromText: "", to: null, toText: "", time: "", arrive: false }, // time "" means leave now
  trips: { status: "idle", list: [], walk: 0, chosen: 0 },
  open: new Map(), // stop lists the rider opened or closed, kept across redraws
  saving: null, // "home" | "work" while the next chosen place is to be kept under that name
  editing: false,
  dragging: false, // the sheet is under a finger; redraws wait
};

/* ---------------------------------------------------------------- building blocks */

/** Element builder. Strings from feeds and search only ever become text nodes. */
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value == null || value === false) continue;
    if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    else if (key === "value") el.value = value;
    else el.setAttribute(key, value === true ? "" : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false && c !== ""));
  return el;
}

const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
  locate: '<path d="M20 4 4 11l7 2 2 7z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chev: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="m9 21 3-6-1-6 4 3 3 1M11 9 8 11l-1 3M14 15l2 6"/>',
  swap: '<path d="M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3"/>',
  pin: '<path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  home: '<path d="m4 11 8-7 8 7M6 9.5V20h12V9.5"/>',
  work: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M9 8V5h6v3"/>',
  out: '<path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  offline: '<path d="M3 3l18 18M5 12.5a10 10 0 0 1 4-2.4M19 12.5a10 10 0 0 0-5-2.6M2 9a15 15 0 0 1 4-2.6M22 9a15 15 0 0 0-11-3.9M8.5 16a5 5 0 0 1 7 0M12 20h.01"/>',
};

function svg(markup) {
  const template = document.createElement("template");
  template.innerHTML = markup; // constants from this file only
  return template.content.firstChild;
}
const icon = (name, size = 20, weight = 2) =>
  svg(`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`);
const liveMark = () =>
  svg('<svg role="img" aria-label="live" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 5.5A4.5 4.5 0 0 1 6.5 10M2 1.5A8.5 8.5 0 0 1 10.5 10"/><circle cx="2.2" cy="9.8" r="1.2" fill="currentColor" stroke="none"/></svg>');

function badge(route, colours, small) {
  const info = state.data.routes[route];
  const { bg, fg } = colours ?? routeColours(info?.[1] || undefined, info?.[2] || undefined);
  return h("span", { class: small ? "badge small" : "badge", style: `background:${bg};color:${fg}` }, route);
}
const colourOf = (route) => routeColours(state.data.routes[route]?.[1] || undefined).bg;
/** A route's colour and the text colour that reads on it. */
function paintOf(route) {
  const info = state.data.routes[route];
  const { bg, fg } = routeColours(info?.[1] || undefined, info?.[2] || undefined);
  return `--c:${bg};--on:${fg}`;
}

const count = (minutes, size = "", live = true, roll = null) =>
  h("span", { class: `count ${size}`, "data-roll": roll }, minutes === 0 ? "Due" : String(minutes), h("span", { class: "unit" }, minutes === 0 ? "" : "min", live && liveMark()));

const walkTime = (minutes) => h("span", { class: "inline" }, icon("walk", 14), duration(minutes));
const alertsLink = (text) => h("a", { class: "alerts", href: ALERTS, target: "_blank", rel: "noopener" }, text, icon("out", 13, 2.2));
const button = (text, href, { glyph, soft, push, onclick } = {}) =>
  h(href ? "a" : "button", { class: `btn${soft ? " soft" : ""}${push ? " push" : ""}`, href, onclick, type: href ? null : "button" }, glyph && icon(glyph, 19, 2.2), text);
// "Where to?" with one tap to the places already saved.
function searchBar() {
  const saved = Object.keys(SAVED).filter((kind) => stored(`mm-${kind}`, null));
  return h("div", { class: "searchbar" },
    h("a", { href: "#plan", "data-k": "where" }, icon("search", 21, 2.4), "Where to?"),
    saved.map((kind) => h("button", { type: "button", "data-k": `go ${kind}`, "aria-label": `Directions ${SAVED[kind].toLowerCase()}`, onclick: () => chooseDestination(stored(`mm-${kind}`, null)) }, icon(kind, 20, 2.2))));
}
// A cross at the end of a field, shown only while it holds text. It keeps the keyboard up, then empties the field.
const clearButton = (onclear) => h("button", {
  class: "clear", type: "button", "aria-label": "Clear",
  onpointerdown: (e) => e.preventDefault(),
  onclick: (e) => {
    const input = e.currentTarget.parentElement.querySelector("input");
    input.value = "";
    onclear();
    input.focus();
  },
}, icon("close", 16, 2.4));
const heading = (text, cls = "title") => h("h1", { class: cls, tabindex: "-1" }, text);
const message = (title, text, ...actions) => [heading(title), h("p", { class: "sub" }, text), h("div", { class: "stack" }, actions)];

// Back means the browser's back, except on the screen the app was opened on: nothing of ours is behind it.
function goBack(event) {
  event.preventDefault();
  if (history.state?.entry) go(event.currentTarget.getAttribute("href").slice(1), true);
  else history.back();
}
const backFloat = (fallback) => h("a", { class: "float back phone", href: fallback, "aria-label": "Back", onclick: goBack }, icon("back", 24, 2.3));
const backInline = (fallback, cls = "iconbtn") => h("a", { class: cls, href: fallback, "aria-label": "Back", onclick: goBack }, icon("back", 24, 2.3));
const locateFloat = () => h("button", { class: "float locate", type: "button", "aria-label": "Use my location", onclick: locate }, icon("locate", 21, 2.2));

function skeleton() {
  const bar = (width, height = 12) => h("span", { class: "bar", style: `width:${width}px;height:${height}px` });
  return h("div", { "aria-hidden": "true" }, [156, 184, 132, 170].map((w) =>
    h("div", { class: "skeleton" }, bar(46, 28), h("span", { class: "grow" }, bar(w), bar(76, 10)), bar(40, 24))));
}

/* ---------------------------------------------------------------- data */

async function getJSON(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`${response.status} from ${new URL(url).host}`);
  return response.json();
}

const stored = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const store = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode: nothing is remembered */
  }
};

const timed = (place) => ({ ...place, walk: state.walks.get(placeKey(place)) ?? walkMinutes(place.distance) });
// Every stop in reach, shortest walk first: a line often calls only at one of the farther ones.
const nearbyStops = () =>
  state.here ? nearest(state.data.stops, state.here, REACH).map(timed).sort((a, b) => a.walk - b.walk || a.distance - b.distance) : [];

function stopById(id) {
  const stop = state.data.stops.find((s) => s.id === id);
  return stop && timed({ ...stop, distance: state.here ? nearest([stop], state.here)[0].distance : 0 });
}

const servicesAt = (stop) => departures([{ stop, predictions: state.preds.get(stop.id) ?? [] }], Date.now())[0]?.services ?? [];
const board = () => departures(nearbyStops().map((stop) => ({ stop, predictions: state.preds.get(stop.id) ?? [] })), Date.now());

const route_ = () => location.hash.slice(1).split("/").map(decodeURIComponent);
const isWide = () => innerWidth >= 800;
const isLive = () => ["near", "stop", "ride"].includes(route_()[0]);

/** Walking times along real streets, asked once per place. Until they arrive, the estimate stands. */
function loadWalks() {
  const here = state.here;
  if (state.walksFor === here) return;
  state.walksFor = here;
  const places = [...nearest(state.data.stops, here, REACH), ...nearest(state.data.rail, here, REACH)];
  if (!places.length) return;
  const many = places.map((p) => `${p.lat};${p.lon}`).join(",");
  getJSON(`${WALKS}&one=${here.lat};${here.lon}&many=${encodeURIComponent(many)}`)
    .then((json) => {
      if (state.here !== here) return;
      state.walks = parseWalks(json, places);
      render();
    })
    .catch(() => state.here === here && (state.walksFor = null)); // asked again at the next refresh
}

async function arrivals(stop) {
  const json = await getJSON(`${FEED}predictions&stopId=${encodeURIComponent(stop.id)}`);
  // The feed reports trouble, such as too many requests, inside an ordinary reply.
  if (json.Error?.shouldRetry === "true") throw new Error(json.Error.content);
  return parsePredictions(json, Date.now());
}

async function refresh() {
  if (!state.here || !isLive() || document.hidden) return;
  const generation = ++state.generation;
  const [screen, id] = route_();
  loadWalks();
  // On Nearby, every stop in reach is asked every 5 minutes (every minute while the list is empty);
  // in between, only those with a line on the list.
  const listed = board().map((group) => group.stop);
  const sweep = screen === "near" && Date.now() - state.sweptAt > (listed.length ? 300000 : 60000);
  const reach = screen === "near" ? nearbyStops() : [];
  const stops = screen === "near" ? (sweep ? reach : listed) : [stopById(id)].filter(Boolean);
  const answers = await Promise.allSettled(stops.map(arrivals));
  if (generation !== state.generation) return;
  // A stop that wasn't asked this time must not fill a gap with old times.
  for (const stop of reach) if (!stops.some((s) => s.id === stop.id)) state.preds.delete(stop.id);
  answers.forEach((answer, i) => answer.status === "fulfilled" && state.preds.set(stops[i].id, answer.value));
  state.failed = stops.length > 0 && answers.every((a) => a.status === "rejected");
  if (!state.failed) {
    state.fetchedAt = Date.now();
    // If some stops didn't answer, sweep again at the next refresh.
    if (sweep) state.sweptAt = answers.every((a) => a.status === "fulfilled") ? Date.now() : Date.now() - 300000;
  }
  render();
  const featured = featuredRoute();
  if (!featured || state.failed) return;
  await loadRoute(featured, generation);
  if (screen === "ride") await loadCalls(id, route_()[2], generation);
}

/** The vehicle you can still walk to in time, else the next one. */
function catchable(service, stop) {
  const leave = leaveBy(service.times.map((p) => minutesLeft(p.time, Date.now())), stop.walk);
  return service.times[leave.ride.length ? leave.missed.length : 0];
}

/** When the vehicle you'd catch reaches each stop after yours: one more request to the same feed. */
async function loadCalls(id, key, generation) {
  const stop = stopById(id);
  const service = stop && servicesAt(stop).find((s) => s.key === key);
  const route = service && state.stopLists.get(service.route);
  if (!route) return;
  const target = catchable(service, stop);
  const asked = stopsAfter(route, id, target).map((s) => `&stops=${encodeURIComponent(`${service.route}|${s.tag}`)}`);
  if (!asked.length) return;
  const json = await getJSON(`${FEED}predictionsForMultiStops${asked.join("")}`).catch(() => ({}));
  if (generation !== state.generation) return;
  state.calls = { id, vehicle: target.vehicle, times: parseCalls(json, target.vehicle, target.time, Date.now()) };
  render();
}

/** The route whose shape and vehicles the current map shows. */
function featuredRoute() {
  const [screen, , key] = route_();
  if (screen === "ride") return key?.split("|")[0];
  if (screen === "stop") return servicesAt(stopById(route_()[1]) ?? { id: "" })[0]?.route;
  return board()[0]?.services[0]?.route;
}

async function loadRoute(route, generation) {
  const tag = encodeURIComponent(route);
  const [shape, vehicles] = await Promise.allSettled([
    state.paths.has(route) ? null : getJSON(`${FEED}routeConfig&r=${tag}&verbose`), // without it, some branches are left out
    getJSON(`${FEED}vehicleLocations&r=${tag}&t=0`),
  ]);
  if (shape.status === "fulfilled" && shape.value) {
    state.paths.set(route, parseRoutePaths(shape.value));
    state.stopLists.set(route, parseRouteStops(shape.value));
  }
  if (vehicles.status === "fulfilled") state.vehicles.set(route, parseVehicles(vehicles.value, Date.now()));
  if (generation === state.generation) render();
}

function setPlace(place) {
  state.here = place;
  state.generation++;
  state.preds.clear();
  state.fetchedAt = 0;
  state.sweptAt = 0;
  state.walks = new Map();
  state.walksFor = null;
  state.allLines = false;
  state.allStops = false;
  state.failed = false;
  state.plan.from = null;
  state.plan.fromText = "";
  store("mm-place", place);
}

const cornerName = (place) => {
  const [stop] = nearest(state.data.stops, place, { radius: 400, limit: 1 });
  return stop ? stopLabel(stop.name).name.replace(" at ", " & ") : "Your location";
};

function locate() {
  if (!navigator.geolocation) return go("off");
  state.locating = true;
  go("locating");
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (!state.locating) return; // the rider moved on
      state.locating = false;
      const point = { lat: coords.latitude, lon: coords.longitude };
      if (!insideToronto(point)) return go("outside", true);
      setPlace({ ...point, label: cornerName(point), mine: true });
      go("near", true);
    },
    (error) => {
      if (!state.locating) return;
      state.locating = false;
      go(error.code === error.PERMISSION_DENIED ? "off" : "lost", true);
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
  );
}

/** Update position quietly, only where permission was already given: no prompt on page load. */
async function relocateIfAllowed() {
  if (!state.here?.mine) return;
  const permission = await navigator.permissions?.query({ name: "geolocation" }).catch(() => null);
  if (permission?.state !== "granted") return;
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    const point = { lat: coords.latitude, lon: coords.longitude };
    if (!insideToronto(point) || !state.here?.mine) return;
    setPlace({ ...point, label: cornerName(point), mine: true });
    render();
    refresh();
  }, () => {});
}

async function searchPlaces(text) {
  const corner = findIntersection(state.data.stops, text, state.here ?? DOWNTOWN);
  if (corner) {
    // Say the corner the way it was asked for: "King & Yonge", even if the stop is named "Yonge at King".
    const parts = stopLabel(corner.label).name.split(" at ");
    if (parts[1] && text.trim().toLowerCase().startsWith(parts[1].split(" ")[0].toLowerCase())) parts.reverse();
    return [{ lat: corner.lat, lon: corner.lon, label: parts.join(" & "), exact: true }];
  }
  const { features } = await getJSON(SEARCH + encodeURIComponent(text));
  const places = features.filter((f) => f.properties.countrycode === "CA").map(({ properties: p, geometry }) => {
    // An address reads "12 Example Street"; a named place keeps its name and gives the street beneath.
    const street = [p.housenumber, p.street].filter(Boolean).join(" ");
    const where = [p.locality, p.district, p.city].filter(Boolean);
    return {
      lat: geometry.coordinates[1],
      lon: geometry.coordinates[0],
      label: p.name || street || p.city,
      detail: [...new Set([p.name && street, ...where].filter(Boolean))].join(", "),
    };
  });
  // One place is often mapped twice; two rows that read the same are no choice at all.
  return places.filter((p, i) => places.findIndex((q) => q.label === p.label && q.detail === p.detail) === i);
}

/** Runs a search the rider asked for. `pick` receives the chosen place. */
async function find(text, pick) {
  clearTimeout(suggestTimer);
  const query = text.trim();
  if (!query || state.find.busy) return;
  state.find = { text: query, results: null, message: "Searching…", busy: true, pick };
  render();
  const mine = state.find;
  try {
    const results = await searchPlaces(query);
    if (state.find !== mine) return;
    state.find = { text: query, results, message: results.length ? "" : `No match in Toronto for “${query}”. Try an intersection, like King and Yonge.`, busy: false, pick };
    if (results.length === 1 && results[0].exact) return pick(results[0]);
  } catch {
    if (state.find !== mine) return;
    state.find = { text: query, results: null, message: "Couldn’t reach address search. Try again, or use an intersection like King and Yonge.", busy: false, pick };
  }
  render();
}

const resetFind = () => (state.find = { text: "", results: null, message: "", busy: false });

/** Suggestions while the rider types: a short pause after the last key, then the same search as Enter. */
let suggestTimer = 0;
function suggest(text, pick) {
  clearTimeout(suggestTimer);
  const query = text.trim();
  if (query.length < 3) {
    if (state.find.results || state.find.message) {
      state.find = { text, results: null, message: "", busy: false };
      state.paint?.();
    }
    return;
  }
  suggestTimer = setTimeout(async () => {
    const mine = (state.find = { text, results: null, message: "", busy: false, pick });
    try {
      mine.results = await searchPlaces(query);
    } catch {
      return; // the suggestions simply don't appear; Enter still reports the trouble
    }
    if (state.find === mine) state.paint?.();
  }, 300);
}

/** What sits under the fields: search results, or `fallback` before anything is typed. Typing repaints only this, so the keyboard stays up. */
function outcome(fallback) {
  const el = h("div", { class: "outcome" });
  const paint = () => el.replaceChildren(...[findOutcome(), !state.find.results && !state.find.message && fallback()].flat(Infinity).filter(Boolean));
  paint();
  state.paint = paint;
  return el;
}

function placeList(entries) {
  return h("ul", { class: "places" }, entries.map(({ label, detail, onclick }) =>
    h("li", null, h("button", { type: "button", onclick }, h("span", { class: "mark" }, icon("pin", 18)), h("span", { class: "grow" }, label, detail && h("small", null, detail))))));
}

const findOutcome = () => [
  state.find.message && h("p", { class: "sub", role: "status" }, state.find.message),
  state.find.results?.length > 0 && placeList(state.find.results.map((r) => ({ ...r, onclick: () => state.find.pick(r) }))),
  state.find.results?.some((r) => !r.exact) && h("p", { class: "note" }, "Search results © OpenStreetMap contributors."),
];

/* ---------------------------------------------------------------- trips */

function planTrip() {
  const from = state.plan.from ?? state.here;
  const params = new URLSearchParams({ fromPlace: `${from.lat},${from.lon}`, toPlace: `${state.plan.to.lat},${state.plan.to.lon}` });
  if (state.plan.time) {
    params.set("time", new Date(state.plan.time).toISOString());
    params.set("arriveBy", String(state.plan.arrive));
  }
  const request = { status: "loading", list: [], walk: 0, chosen: 0, from, when: state.plan.time ? new Date(state.plan.time) : new Date() };
  state.trips = request;
  getJSON(`${PLANNER}&${params}`)
    .then((json) => {
      // soonest arrival first: the planner's later ones are often the quickest
      request.list = (json.itineraries ?? []).slice(0, 6).map(parseTrip).sort((a, b) => a.end - b.end || a.minutes - b.minutes);
      request.walk = json.direct?.[0] ? Math.round(json.direct[0].duration / 60) : 0;
      request.status = "ok";
    })
    .catch(() => (request.status = "error"))
    .finally(() => state.trips === request && render());
}

function chooseDestination(place) {
  if (state.saving) {
    store(`mm-${state.saving}`, { lat: place.lat, lon: place.lon, label: place.label });
    state.saving = null;
  }
  state.plan.to = place;
  state.plan.toText = place.label;
  const recent = stored("mm-recent", []).filter((p) => p.label !== place.label);
  store("mm-recent", [{ lat: place.lat, lon: place.lon, label: place.label, detail: place.detail }, ...recent].slice(0, 5));
  resetFind();
  if (!state.plan.from && !state.here) {
    state.find.message = "Add a starting point first.";
    return render();
  }
  planTrip();
  go("options");
}

function pickFrom(place) {
  state.plan.from = place;
  state.plan.fromText = place.label;
  resetFind();
  if (state.plan.toText) find(state.plan.toText, chooseDestination);
  else render();
}

function submitPlan(event) {
  event.preventDefault();
  document.activeElement?.blur(); // put the keyboard away so the answers show
  snapSheet("");
  const { fromText, from, toText } = state.plan;
  if (fromText && !from) return find(fromText, pickFrom);
  find(toText, chooseDestination);
}

function swapEnds() {
  const plan = state.plan;
  const from = plan.from ?? state.here;
  if (!plan.to || !from) return;
  [plan.from, plan.to] = [plan.to, from];
  [plan.fromText, plan.toText] = [plan.from.label, from.label];
  resetFind();
  render();
}

/** A boarding place, short enough to sit on the map: platforms and bracketed notes are left to the steps. */
function tagText(name) {
  const short = name.replace(/\s*(\(.*\)| - .*| (lrt|subway|(north|south|east|west)bound)? ?platform( \w+)?)$/i, "").replace(/ station$/i, "");
  return short.length > 24 ? `${short.slice(0, 23).trim()}…` : short;
}

function tripScene(trip, key, labels) {
  const lines = trip.legs.map((leg) => ({ coords: leg.line, walk: leg.walk, colour: leg.walk ? null : leg.colours.bg }));
  const points = lines.flatMap((l) => l.coords);
  const markers = [{ kind: "you", at: points[0] }, { kind: "dest", at: points.at(-1) }];
  if (labels) {
    const rides = trip.legs.filter((l) => !l.walk);
    const texts = rides.map((leg) => tagText(leg.from));
    const offsets = tagOffsets(rides.map((leg) => leg.line[0]), texts, points);
    rides.forEach((leg, i) => markers.push({ kind: "node", at: leg.line[0] }, { kind: "tag", at: leg.line[0], text: texts[i], offset: offsets[i] }));
  }
  return { key, lines, markers, points };
}

/* ---------------------------------------------------------------- screens */

const idle = () => {
  const at = state.here ?? DOWNTOWN;
  return { key: `idle ${at.lat} ${at.lon}`, lines: [], markers: [], points: [[at.lon, at.lat]], zoom: 14.5 };
};

function welcome() {
  return {
    size: "auto",
    scene: idle(),
    body: [
      h("div", { class: "brand" }, h("img", { src: "icon.svg", alt: "", width: 34, height: 34 }), "Maple Mover"),
      h("h1", { class: "hero", tabindex: "-1" }, "Know when ", h("br"), "to leave."),
      h("p", { class: "lead" }, "Live TTC arrivals around you, timed to your walk to the stop."),
      h("div", { class: "stack" }, button("Use my location", null, { glyph: "locate", onclick: locate }), button("Search a place", "#place", { glyph: "search", soft: true })),
      h("p", { class: "note" }, "Free, with no account. Not affiliated with the TTC."),
    ],
  };
}

function locating() {
  const at = state.here ?? DOWNTOWN;
  return {
    size: "half",
    scene: { key: "locating", lines: [], markers: [{ kind: "you", finding: true, at: [at.lon, at.lat] }], points: [[at.lon, at.lat]], zoom: 14.5 },
    body: [
      searchBar(),
      h("div", { role: "status", style: "padding:4px 0 12px" }, h("h1", { class: "title", tabindex: "-1", style: "font-size:16px" }, "Finding stops near you"), h("p", { class: "sub" }, "Nearby stops are worked out on this device.")),
      skeleton(),
      button("Search a place instead", "#place", { glyph: "search", soft: true, push: true }),
    ],
  };
}

function placeScreen(title, text) {
  const pick = (place) => {
    resetFind();
    setPlace(place);
    go("near");
  };
  const submit = (event) => {
    event.preventDefault();
    find(state.find.text, pick);
  };
  const choose = (name) => () => {
    state.find.text = name;
    submit(new Event("submit"));
  };
  return {
    size: "half",
    scene: idle(),
    chrome: [backFloat(state.here ? "#near" : "#welcome")],
    body: [
      h("div", { class: "pagehead" }, backInline(state.here ? "#near" : "#welcome", "iconbtn desk"), heading(title)),
      h("p", { class: "sub" }, text),
      h("form", { onsubmit: submit, role: "search", style: "margin:16px 0 8px" },
        h("label", { class: "field" }, icon("search", 21, 2.4), h("span", { class: "sr" }, "Intersection or address"),
          h("input", { "data-k": "place", type: "search", enterkeyhint: "search", autocorrect: "off", spellcheck: "false", placeholder: "Intersection or address", value: state.find.text, oninput: (e) => { state.find.text = e.target.value; suggest(e.target.value, pick); } }),
          clearButton(() => { resetFind(); state.paint?.(); }))),
      outcome(() => placeList(CORNERS.map((name) => ({ label: name, onclick: choose(name) })))),
    ],
  };
}

/** Everything a rider needs about one line at one stop. `lead` is the one to catch: it wears its route colour. */
function departureCard(service, stop, { stale, lead }) {
  const mins = service.times.map((p) => minutesLeft(p.time, Date.now()));
  const leave = leaveBy(mins, stop.walk);
  const target = service.times[leave.ride.length ? leave.missed.length : 0];
  let status = null;
  let next;
  let later;
  if (stale) {
    const [first, ...rest] = service.times.map((p) => clock(p.time));
    next = h("span", { class: "then" }, first);
    later = rest.slice(0, 2).join(", ");
  } else {
    if (!leave.ride.length) status = h("span", { class: "status" }, "Too close to catch");
    else if (leave.wait <= 0) status = h("span", { class: "status go" }, "Leave now");
    else status = h("span", { class: "status" }, `Leave in ${duration(leave.wait)}`);
    const [soonest, ...rest] = (leave.ride.length ? leave.ride : mins).slice(0, 3);
    next = count(soonest, "", !target.slips, `${stop.id} ${service.key}`);
    later = rest.length > 0 && `then ${rest.join(", ")}`;
  }
  const { name, side } = stopLabel(stop.name);
  return h("li", null, h("a", { class: lead ? "card lead" : "card", style: paintOf(service.route), "data-k": `${stop.id} ${service.key}`, href: `#ride/${stop.id}/${encodeURIComponent(service.key)}` },
    h("span", { class: "num" }, service.route),
    h("span", { class: "dest" }, `${service.heading} to ${service.destination}`),
    h("span", { class: "times" }, next),
    lead && h("span", { class: "where" }, `${side ? `${name}, ${side}` : name}\u00a0· ${stop.walk}\u00a0min\u00a0walk`),
    status,
    later && h("span", { class: "later" }, later),
    !stale && target.slips && h("span", { class: "slips" }, "May slip: terminal break first")));
}

/** The lines at one stop share one card, so the stop and the walk to it are said once. */
function stopCard(stop, lines, stale) {
  const { name, side } = stopLabel(stop.name);
  return h("li", { class: "group", "data-k": `group ${stop.id}`, "data-group": true },
    h("a", { class: "stophead", href: `#stop/${stop.id}` },
      h("span", { class: "grow" }, h("b", null, name), h("small", null, [side && side[0].toUpperCase() + side.slice(1), `${stop.walk} min walk`].filter(Boolean).join(" · "))),
      icon("chev", 14, 2.4)),
    h("ul", { class: "rows" }, lines.map(({ service }) => departureCard(service, stop, { stale }))));
}

function banner() {
  return h("div", { class: "banner", role: "status" }, icon("offline", 21),
    h("span", { class: "grow" }, h("b", null, "Can’t reach the TTC"), state.fetchedAt ? `Times from ${clock(state.fetchedAt)}` : "No arrivals yet"),
    h("button", { type: "button", onclick: refresh }, "Retry"));
}

/** Stops as rows: the name, how far, and the lines the schedule has calling there. */
function stopRows(stops, away) {
  return h("ul", { class: "stoplist" }, stops.map((stop) => {
    const { name, side } = stopLabel(stop.name);
    return h("li", null, h("a", { href: `#stop/${stop.id}`, "data-k": `row ${stop.id}` },
      h("span", { class: "grow" }, h("span", { class: "dest" }, name),
        h("span", { class: "where" }, [side && side[0].toUpperCase() + side.slice(1), away(stop)].filter(Boolean).join(" · ")),
        h("span", { class: "serves" }, (stop.routes ?? []).map((route) => badge(route, null, true)))),
      icon("chev", 14, 2.4)));
  }));
}

function stations() {
  return nearest(state.data.rail, state.here, { radius: 700, limit: 2 }).map(timed);
}

/** `first` is the card at the top of the list: the map draws its walk and its route. */
function nearbyScene(groups, first) {
  const here = [state.here.lon, state.here.lat];
  const markers = [{ kind: "you", at: here }];
  const lines = [];
  for (const station of stations()) {
    markers.push({ kind: "station", at: [station.lon, station.lat], line: station.lines.join(" "), text: station.name.replace(/ Station$/, "") });
  }
  for (const { stop } of groups.filter((g) => g.stop !== first?.stop)) {
    markers.push({ kind: "stop", at: [stop.lon, stop.lat], href: `#stop/${stop.id}`, label: stopLabel(stop.name).name });
  }
  if (first) {
    addWalk(markers, lines, first.stop);
    addRoute(markers, lines, first.service, first.stop);
  }
  return { key: `near ${state.here.lat} ${state.here.lon}`, markers, lines, points: [here], zoom: 15.7 };
}

function addWalk(markers, lines, stop) {
  const here = [state.here.lon, state.here.lat];
  const there = [stop.lon, stop.lat];
  lines.push({ walk: true, coords: [here, there] });
  markers.push({ kind: "pin", at: there, href: `#stop/${stop.id}`, label: stopLabel(stop.name).name });
  markers.push({ kind: "eta", at: here, text: `${stop.walk} min walk`, offset: [0, 28] });
}

/** Route shape, and the vehicle the rider would catch, labelled with its minutes. */
function addRoute(markers, lines, service, stop) {
  const colour = colourOf(service.route);
  for (const coords of state.paths.get(service.route) ?? []) lines.push({ coords, colour });
  const mins = service.times.map((p) => minutesLeft(p.time, Date.now()));
  const target = service.times[leaveBy(mins, stop.walk).missed.length] ?? service.times[0];
  const vehicle = !state.failed && state.vehicles.get(service.route)?.find((v) => v.id === target.vehicle);
  if (!vehicle) return null;
  const minutes = minutesLeft(target.time, Date.now());
  const quiet = staleMinutes(vehicle.seen, Date.now());
  const at = [vehicle.lon, vehicle.lat];
  markers.push({ kind: "car", at, old: Boolean(quiet), colour: quiet ? "#6b7280" : colour, text: service.route, eta: quiet ? `${quiet} min ago` : minutes ? `${minutes} min` : "Due" });
  return { at, near: nearest([vehicle], stop)[0].distance < 900 };
}

function near() {
  const groups = board();
  const loading = !state.sweptAt && !state.failed;
  const stale = state.failed;
  const rail = stations();
  // What you can catch soonest comes first, counting the walk twice so a close stop beats a far one.
  // A ride to a station that's at most 2 minutes more walking than its stop goes last: it saves nothing.
  const inReach = nearest(state.data.rail, state.here, REACH).map(timed);
  const pointless = ({ stop, service }) => stationIn(service.destination) !== undefined &&
    inReach.some((s) => stationIn(s.name) === stationIn(service.destination) && s.walk <= stop.walk + 2);
  const rank = (line) => (leaveBy(line.service.times.map((p) => minutesLeft(p.time, Date.now())), line.stop.walk).ride[0] ?? 999) + line.stop.walk + (pointless(line) ? 2000 : 0);
  const lines = groups.flatMap(({ stop, services }) => services.map((service) => ({ stop, service }))).sort((a, b) => rank(a) - rank(b));
  const chip = (cls) => h("a", { class: cls, href: "#plan", "aria-label": `Plan a trip from ${state.here.label}` }, h("span", { class: "dot" }), state.here.label, icon("down", 15, 2.4));
  const body = [
    h("div", { class: "desk", style: "align-items:center;gap:12px;margin-bottom:8px" },
      h("img", { src: "icon.svg", alt: "", width: 30, height: 30 }), h("b", { class: "grow", style: "font-size:16px" }, "Maple Mover"),
      chip("inline")),
    h("h1", { class: "sr", tabindex: "-1" }, `Departures near ${state.here.label}`),
    searchBar(), // the trip planner is a separate service, so it stays when the TTC feed is down
    stale && banner(),
  ];
  if (!nearbyStops().length) {
    body.push(message("No stops close by", "There is no TTC stop within 700 m of this place.", button("Search a place", "#place", { glyph: "search" })));
  } else if (loading) {
    body.push(h("p", { class: "sr", role: "status" }, "Loading arrivals"), skeleton());
  } else {
    const shown = state.allLines || lines.length <= 14 ? lines : lines.slice(0, 12);
    // The first line stands alone; the rest sit under their stops, in the order their best line ranks.
    // Out-of-date times can't say which to catch, so then nothing stands alone.
    const lead = stale ? null : shown[0];
    const stops = new Map();
    for (const line of shown.slice(lead ? 1 : 0)) stops.get(line.stop.id)?.push(line) ?? stops.set(line.stop.id, [line]);
    if (shown.length) {
      body.push(h("ul", { class: "cards" }, lead && departureCard(lead.service, lead.stop, { lead: true }),
        [...stops.values()].map((group) => stopCard(group[0].stop, group, stale))));
    }
    if (shown.length < lines.length) body.push(h("button", { class: "btn soft more", type: "button", "data-k": "more", onclick: () => { state.allLines = true; render(); } }, `Show all ${lines.length} lines`));
    if (!groups.length && !stale) body.push(h("p", { class: "sub", role: "status", style: "padding:8px 0 16px" }, "Nothing is predicted at the stops around you right now."));
  }
  // The cards and the map already show stops, so the full list waits until it's asked for.
  const around = nearbyStops();
  if (around.length && !state.allStops) body.push(h("button", { class: "btn soft more", type: "button", "data-k": "morestops", onclick: () => { state.allStops = true; render(); } }, `All ${around.length} stops nearby`));
  else if (around.length) body.push(h("h2", { class: "section" }, "Stops nearby", h("small", null, "within 700 m")), stopRows(around, (stop) => `${stop.walk} min walk`));
  if (rail.length) {
    body.push(h("h2", { class: "section" }, "Stations", h("small", null, "no live times")), h("ul", { class: "stations" }, rail.map((s) =>
      h("li", null, s.lines.map((line) => badge(line, null, true)),
        h("span", { class: "grow" }, h("span", { class: "dest" }, stopLabel(s.name).name), h("span", { class: "where" }, `${s.walk} min walk`)),
        alertsLink("Alerts")))));
  }
  body.push(h("p", { class: "note" }, "TTC data under the ",
    h("a", { href: "https://open.toronto.ca/open-data-license/" }, "Open Government Licence – Toronto"), ". Not affiliated with the TTC."));
  return { size: "half", scene: nearbyScene(groups, lines[0]), chrome: [chip("float chip phone"), locateFloat()], body };
}

function stopScene(stop, service, key) {
  const markers = [{ kind: "you", at: [state.here.lon, state.here.lat] }];
  const lines = [];
  addWalk(markers, lines, stop);
  const vehicle = service && addRoute(markers, lines, service, stop);
  const points = [[state.here.lon, state.here.lat], [stop.lon, stop.lat]];
  if (vehicle?.near) points.push(vehicle.at);
  // A far-off place would zoom out to the whole city, so centre on the stop instead.
  const far = stop.distance > 2000;
  return { key: `${key} ${Boolean(vehicle?.near)}`, markers, lines, points: far ? [[stop.lon, stop.lat]] : points, zoom: 16 };
}

/** Which way one stop lies from another, to tell apart two with the same name. */
const compass = (from, to) => {
  const north = to.lat - from.lat;
  const east = (to.lon - from.lon) * Math.cos((from.lat * Math.PI) / 180);
  return Math.abs(north) > Math.abs(east) ? (north > 0 ? "north" : "south") : east > 0 ? "east" : "west";
};

function stopScreen(id) {
  const stop = stopById(id);
  if (!stop) return notFound();
  const { name, side } = stopLabel(stop.name);
  const services = servicesAt(stop);
  const waiting = !state.preds.has(id) && !state.failed;
  // The other side of the road, and the other corners of the junction.
  const beside = nearest(state.data.stops.filter((s) => s.id !== id), stop, { radius: 150, limit: 3 });
  return {
    size: "half",
    scene: stopScene(stop, services[0], `stop ${id}`),
    chrome: [backFloat("#near"), locateFloat()],
    body: [
      h("div", { class: "pagehead" }, backInline("#near", "iconbtn desk"), heading(name)),
      h("p", { class: "sub", style: "margin-bottom:12px" }, [side && side[0].toUpperCase() + side.slice(1), `Stop ${id}`, `${stop.walk} min walk`].filter(Boolean).join(" · ")),
      state.failed && banner(),
      waiting && skeleton(),
      !waiting && !services.length && !state.failed && h("p", { class: "sub", role: "status" }, "Nothing is predicted at this stop right now."),
      services.length > 0 && h("ul", { class: "rows panel" }, services.map((service) => departureCard(service, stop, { stale: state.failed }))),
      beside.length > 0 && [h("h2", { class: "section" }, "Stops beside this one"), stopRows(beside, (other) => `${Math.round(other.distance / 10) * 10 || 10} m ${compass(stop, other)}`)],
    ],
  };
}

function callList(stop, service) {
  const route = state.stopLists.get(service.route);
  const target = catchable(service, stop);
  const after = route ? stopsAfter(route, stop.id, target) : [];
  if (!after.length) return null;
  const calls = !state.failed && state.calls?.id === stop.id && state.calls.vehicle === target.vehicle ? state.calls.times : null;
  const rows = [{ name: stopLabel(stop.name).name, time: state.failed ? null : target.time }];
  for (const s of after) {
    const name = stopLabel(state.data.stops.find((x) => x.id === s.id)?.name ?? s.name).name;
    const time = calls?.get(s.tag);
    // A loop is listed once for arriving and once for leaving.
    if (rows.at(-1)?.name === name) rows.at(-1).time ??= time;
    else rows.push({ name, time });
  }
  return [
    h("h2", { class: "section" }, "Next stops", h("small", null, `on the ${clock(target.time)}`)),
    h("ol", { class: "calls", style: `--c:${colourOf(service.route)}` }, rows.map(({ name, time }, i) =>
      h("li", null, h("span", { class: "grow" }, name, (i === 0 || i === rows.length - 1) && h("small", null, i === 0 ? "You board here" : "End of the line")),
        time && h("time", null, clock(time))))),
  ];
}

/** From now to the vehicle: the minutes you can still wait where you are, then the walk. */
function journey(wait, walk, arrives) {
  return h("div", { class: "journey" },
    wait > 0 && h("span", { class: "waiting", style: `flex-grow:${wait}` }, h("i", null), h("span", null, "Now")),
    h("span", { class: "walking", style: `flex-grow:${Math.max(walk, 1)}` }, h("i", null),
      h("span", null, h("span", null, wait > 0 ? `Leave ${clock(arrives - walk * 60000)}` : "Now"), h("span", null, `At stop ${clock(arrives)}`))));
}

function rideScreen(id, key) {
  const stop = stopById(id);
  if (!stop || !key) return notFound();
  const { name, side } = stopLabel(stop.name);
  const service = servicesAt(stop).find((s) => s.key === key);
  const [route, direction, destination] = key.split("|");
  const body = [
    h("div", { class: "ridehero", style: paintOf(route) }, backInline(`#stop/${id}`, "iconbtn desk"), h("span", { class: "num" }, route),
      h("span", { class: "grow" }, h("h1", { tabindex: "-1" }, `${direction} to ${destination}`),
        h("a", { class: "where", "data-k": "stop", href: `#stop/${id}` }, side ? `${name}, ${side}` : name, icon("chev", 12, 2.6)))),
  ];
  if (state.failed) body.push(h("div", { style: "margin-top:12px" }, banner()));
  if (!service) {
    body.push(h("p", { class: "sub", role: "status", style: "margin:16px 0" },
      state.preds.has(id) ? "Nothing more is predicted for this line here." : state.failed ? "" : "Loading arrivals…"));
  } else {
    const mins = service.times.map((p) => minutesLeft(p.time, Date.now()));
    const walk = stop.walk;
    const leave = leaveBy(mins, walk);
    const target = leave.ride.length ? leave.missed.length : 0;
    // When every time carries the same warning, say it once and keep the clock times.
    const allSlip = service.times.length > 1 && service.times.every((p) => p.slips);
    body.push(
      !state.failed && h("div", { class: "leave" },
        h("div", { class: "verdict" },
          h("b", { class: leave.ride.length && leave.wait <= 0 ? "go" : null, "data-roll": "verdict" },
            !leave.ride.length ? "Too close to catch" : leave.wait <= 0 ? "Leave now" : `Leave in ${duration(leave.wait)}`),
          walkTime(walk)),
        leave.ride.length > 0 && journey(Math.max(leave.wait, 0), walk, service.times[target].time),
        service.times[target].slips && h("p", { class: "sub" }, allSlip ? "All of these have a terminal break first, so times may slip." : "This vehicle takes a break at a terminal first, so its time may slip.")),
      h("ol", { class: "nexts", style: paintOf(route) }, service.times.map((p, i) =>
        h("li", { class: i < leave.missed.length ? "gone" : null, "aria-current": i === target && !state.failed ? "true" : null },
          state.failed ? h("span", { class: "then" }, clock(p.time)) : count(mins[i], "mid", !p.slips, `next ${i}`),
          h("small", null, state.failed ? "last known" : i < leave.missed.length ? "too close" : clock(p.time)),
          !state.failed && p.slips && !allSlip && h("small", { class: "slips" }, "may slip")))));
  }
  const calls = service && callList(stop, service);
  if (calls) body.push(calls);
  // Without a stop list there is little to show, so the sheet only takes what it needs. While the list is
  // still on its way the sheet holds its height, rather than dropping and rising again.
  const coming = !state.stopLists.has(route) && !state.failed;
  return { size: calls || coming ? "half" : "auto", scene: stopScene(stop, service, `ride ${id} ${key}`), chrome: [backFloat(`#stop/${id}`), locateFloat()], body };
}

function planScene() {
  const from = state.plan.from ?? state.here;
  if (!from) return idle();
  const ends = [from, state.plan.to].filter(Boolean);
  const markers = [{ kind: "you", at: [from.lon, from.lat] }];
  if (state.plan.to) markers.push({ kind: "dest", at: [state.plan.to.lon, state.plan.to.lat] });
  return { key: `plan ${ends.map((p) => `${p.lat} ${p.lon}`).join(" ")}`, lines: [], markers, points: ends.map((p) => [p.lon, p.lat]), zoom: 14.5 };
}

function planScreen() {
  const plan = state.plan;
  const wide = isWide();
  const recent = stored("mm-recent", []);
  const back = state.here ? "#near" : "#welcome";
  const input = (key, label, placeholder, value, mark) =>
    h("label", { class: "field" }, mark, h("span", { class: "sr" }, label),
      h("input", {
        "data-k": key, type: "text", enterkeyhint: "search", autocomplete: "off", autocorrect: "off", spellcheck: "false", placeholder, value,
        oninput: (e) => {
          plan[`${key}Text`] = e.target.value;
          plan[key] = null;
          suggest(e.target.value, key === "from" ? pickFrom : chooseDestination);
        },
      }),
      clearButton(() => { plan[`${key}Text`] = ""; plan[key] = null; resetFind(); state.paint?.(); }));
  // On a phone the fields float at the top, clear of the keyboard, with the map between them and the sheet.
  const form = h("form", { class: wide ? "planform" : "planform plancard", onsubmit: submitPlan },
    !wide && backInline(back),
    h("div", { class: "fields" },
      input("from", "From", state.here ? (state.here.mine ? "Your location" : state.here.label) : "From where?", plan.fromText, h("span", { class: "dot", "aria-hidden": "true" })),
      input("to", "To", "Where to?", plan.toText, h("span", { class: "square", "aria-hidden": "true" }))),
    h("button", { class: "iconbtn swap", type: "button", "aria-label": "Swap start and destination", onclick: swapEnds }, icon("swap", 21)),
    h("button", { class: "sr", type: "submit" }, "Search"));
  const shortcut = ([kind, name]) => {
    const saved = stored(`mm-${kind}`, null);
    return h("button", {
      type: "button", "data-k": kind, class: state.saving === kind ? "on" : null,
      onclick: () => {
        if (saved && !state.editing) return chooseDestination(saved);
        state.saving = kind;
        state.editing = false;
        plan.to = null;
        plan.toText = "";
        resetFind();
        render();
        document.querySelector('input[data-k="to"]')?.focus();
      },
    }, icon(kind, 17), !saved ? `Set ${name.toLowerCase()}` : state.editing ? `Change ${name.toLowerCase()}` : name);
  };
  const anySaved = Object.keys(SAVED).some((kind) => stored(`mm-${kind}`, null));
  return {
    size: "half",
    scene: planScene(),
    chrome: wide ? [] : [form],
    body: [
      wide ? [h("div", { class: "pagehead" }, backInline(back), heading("Plan a trip", "")), form] : h("h1", { class: "sr", tabindex: "-1" }, "Plan a trip"),
      h("div", { class: "when" },
        Object.entries(SAVED).map(shortcut),
        anySaved && h("button", { type: "button", class: "quiet", "data-k": "edit", onclick: () => { state.editing = !state.editing; state.saving = null; render(); } }, state.editing ? "Done" : "Edit")),
      state.saving && h("p", { class: "sub", role: "status" }, `Search for your ${state.saving} address. It’s saved on this device.`),
      outcome(() => placeList(recent.length
        ? recent.map((p) => ({ ...p, onclick: () => chooseDestination(p) }))
        : IDEAS.map(([name, detail]) => ({ label: name, detail, onclick: () => { plan.toText = name; plan.to = null; find(name, chooseDestination); } })))),
    ],
  };
}

const dayAndTime = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", weekday: "long", hour: "numeric", minute: "2-digit" });
const sourceNote = () =>
  h("p", { class: "note" }, "Routes by ", h("a", { href: "https://transitous.org/sources/" }, "Transitous"), ", with data © OpenStreetMap.");
const scheduleWarning = (trip) =>
  h("p", { class: "warning" }, trip.live ? "Closures and detours may be missing." : "Scheduled times. Closures and detours aren’t included.", " ", alertsLink("TTC alerts"));

/** The trip drawn to scale: how much is walking, and which vehicle takes the rest. */
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** What a trip asks of you. */
function tripFacts(trip) {
  const rides = trip.legs.filter((leg) => !leg.walk);
  if (!rides.length) return null;
  const walking = trip.legs.reduce((sum, leg) => sum + (leg.walk ? leg.minutes : 0), 0);
  return h("p", { class: "facts" }, `${trip.changes ? plural(trip.changes, "change") : "No changes"} · ${plural(rides.reduce((sum, leg) => sum + leg.stops, 0), "stop")} · ${duration(walking)} walking`);
}

const firstRide = (trip) => {
  const ride = trip.legs.find((leg) => !leg.walk);
  return ride ? ` · ${clock(ride.start)} from ${ride.from}` : "";
};

function timeline(trip) {
  // A short trip shares one bar in proportion to minutes. With more than three rides, or more pieces than a
  // phone's width holds, chips are even and leave out the walks between rides: the steps list those.
  const many = trip.legs.length > 6 || trip.legs.filter((leg) => !leg.walk).length > 3;
  const grow = (leg) => `flex-grow:${many ? 0 : leg.minutes}`;
  const shown = trip.legs.filter((leg, i) => !many || !leg.walk || i === 0 || i === trip.legs.length - 1);
  return h("span", { class: "timeline" }, shown.map((leg) =>
    leg.walk
      ? h("span", { class: "foot", style: grow(leg), "aria-label": `walk ${leg.minutes} min` }, icon("walk", 14), String(leg.minutes))
      : h("span", { class: "hop", style: `${grow(leg)};background:${leg.colours.bg};color:${leg.colours.fg}` }, leg.route)));
}

function leaveText(trip) {
  if (state.plan.time) return `Leave at ${clock(trip.start)}`;
  if (trip.start < Date.now() - 60000) return "Leave time has passed";
  const wait = minutesLeft(trip.start, Date.now());
  return wait ? `Leave in ${duration(wait)}` : "Leave now";
}

/** Where from and where to, as one tappable pill over the map. */
const tripPill = () =>
  h("a", { class: "float pill", href: "#plan", "aria-label": "Change the trip" },
    h("span", null, state.trips.from.mine ? "Your location" : state.trips.from.label), icon("chev", 12, 2.6), h("b", null, state.plan.to.label));

/** When no trip comes back, the closest stop to each end is usually the reason. */
function endsNearby(from, to) {
  return [["Closest stop to the start", from], ["Closest stop to the destination", to]].map(([title, place]) => {
    const [stop] = nearest(state.data.stops, place, { limit: 1 });
    if (!stop) return null;
    const away = stop.distance < 950 ? `${Math.round(stop.distance / 10) * 10} m away` : `${(stop.distance / 1000).toFixed(1)} km away`;
    return [h("h2", { class: "section" }, title), stopRows([stop], () => away)];
  });
}

const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const weekday = new Intl.DateTimeFormat("en-CA", { weekday: "short" });
const monthDay = new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric" });
const timeWords = new Intl.DateTimeFormat("en-CA", { hour: "numeric", minute: "2-digit" });

/** What the time pill says: "Leave now", or "Leave at 11:30 p.m. · tomorrow". */
function whenLabel({ time, arrive }) {
  if (!time) return "Leave now";
  const at = new Date(time);
  const away = Math.round((new Date(time.slice(0, 10)) - new Date(dayKey(new Date()))) / 864e5);
  const day = away === 0 ? "today" : away === 1 ? "tomorrow" : `${weekday.format(at)}, ${monthDay.format(at)}`;
  return `${arrive ? "Arrive by" : "Leave at"} ${timeWords.format(at)} · ${day}`;
}

/** A sheet from the bottom to choose when to go: now, leave at, or arrive by, with a day and a time. Nothing changes until Set. */
function pickTime() {
  const plan = state.plan;
  const now = new Date();
  const draft = {
    mode: !plan.time ? "now" : plan.arrive ? "arrive" : "leave",
    day: plan.time ? plan.time.slice(0, 10) : dayKey(now),
    clock: plan.time ? plan.time.slice(11, 16) : `${pad(now.getHours())}:${pad(now.getMinutes())}`,
  };
  const dialog = h("dialog", { class: "whenpick", "aria-label": "When to go" });
  const box = h("div", { class: "box", tabindex: "-1", autofocus: true }); // focus starts on the sheet, not on the first button
  const close = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return dialog.close();
    dialog.classList.add("out");
    dialog.addEventListener("animationend", () => dialog.close(), { once: true });
  };
  const apply = () => {
    Object.assign(plan, draft.mode === "now" ? { time: "", arrive: false } : { time: `${draft.day}T${draft.clock}`, arrive: draft.mode === "arrive" });
    close();
    planTrip();
    render();
  };
  const stamp = () => [dayKey(new Date()), `${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`];
  // Touching the day or time while on Now means you want a time of your own.
  const touched = () => {
    if (draft.mode !== "now") return;
    draft.mode = "leave";
    box.querySelectorAll(".modes button").forEach((b, i) => { b.classList.toggle("on", i === 1); b.setAttribute("aria-pressed", String(i === 1)); });
  };
  const draw = () => {
    const days = [...Array(14)].map((_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
    box.replaceChildren(
      h("span", { class: "handle" }),
      h("div", { class: "modes", role: "group", "aria-label": "When to go" },
        [["now", "Now"], ["leave", "Leave at"], ["arrive", "Arrive by"]].map(([mode, text]) =>
          h("button", { type: "button", class: draft.mode === mode ? "on" : null, "aria-pressed": String(draft.mode === mode), onclick: () => { draft.mode = mode; if (mode === "now") [draft.day, draft.clock] = stamp(); draw(); } }, text))),
      h("ul", { class: "days" }, days.map((d, i) => h("li", null,
        h("button", {
          type: "button", class: dayKey(d) === draft.day ? "on" : null, "aria-pressed": String(dayKey(d) === draft.day), "aria-label": `${weekday.format(d)} ${monthDay.format(d)}`,
          onclick: (e) => { touched(); draft.day = dayKey(d); for (const b of e.currentTarget.closest("ul").querySelectorAll("button")) { b.classList.toggle("on", b === e.currentTarget); b.setAttribute("aria-pressed", String(b === e.currentTarget)); } },
        }, h("small", null, i === 0 ? "Today" : weekday.format(d)), h("b", null, d.getDate()))))),
      h("label", { class: "clock" }, h("span", { class: "sr" }, "Time"),
        h("input", { type: "time", value: draft.clock, oninput: (e) => { if (!e.target.value) return; touched(); draft.clock = e.target.value; } })),
      h("div", { class: "actions" }, button("Cancel", null, { soft: true, onclick: close }), button("Set", null, { onclick: apply })));
    box.querySelector(".days .on")?.scrollIntoView({ inline: "center", block: "nearest" });
  };
  dialog.append(box);
  dialog.addEventListener("click", (e) => e.target === dialog && close());
  dialog.addEventListener("close", () => dialog.remove());
  document.body.append(dialog);
  draw();
  dialog.showModal();
}

/** When to go, above the trip options: a small pill that opens the time sheet. */
function timeBar() {
  return h("div", { class: "when" },
    h("button", { type: "button", class: "timepill", "data-k": "now", "aria-haspopup": "dialog", onclick: pickTime }, icon("clock", 16), whenLabel(state.plan), icon("down", 13, 2.4)));
}

function options() {
  const trips = state.trips;
  const trip = trips.list[trips.chosen];
  const body = [
    h("div", { class: "pagehead desk" }, backInline("#plan", "iconbtn"), h("span", { class: "grow dest" }, `To ${state.plan.to.label}`)),
    h("h1", { class: "sr", tabindex: "-1" }, `Trips to ${state.plan.to.label}`),
    timeBar(),
  ];
  if (trips.status === "loading") body.push(h("p", { class: "sr", role: "status" }, "Finding trips"), skeleton());
  else if (trips.status === "error") body.push(h("p", { class: "sub", role: "status", style: "margin:8px 0 16px" }, "Couldn’t reach the trip planner."), button("Try again", null, { onclick: () => { planTrip(); render(); } }));
  else if (!trip) {
    body.push(h("p", { class: "sub", role: "status", style: "margin:8px 0 16px" }, trips.walk ? `No transit trip found. Walking takes about ${duration(trips.walk)}.` : "No trip found. Try another place or time."), button("Change the trip", "#plan"), endsNearby(trips.from, state.plan.to));
  } else {
    body.push(
      h("ul", { class: "options" }, trips.list.map((t, i) => h("li", null, h("a", { class: "option", href: "#steps", "data-k": `option ${i}`, onclick: () => (trips.chosen = i) },
        h("span", { class: "head" }, h("b", null, duration(t.minutes)), h("span", null, `${clock(t.start)} – ${clock(t.end)}`)),
        timeline(t),
        h("span", { class: "status" }, h("span", { class: t.start < Date.now() - 60000 && !state.plan.time ? null : "go" }, leaveText(t)), firstRide(t)))))),
      scheduleWarning(trip),
      sourceNote());
  }
  const wideBack = backFloat("#plan");
  return { size: "half", scene: trip ? tripScene(trip, `options ${trips.chosen} ${trip.end}`) : idle(), chrome: [wideBack, tripPill()], body };
}

function steps() {
  const trip = state.trips.list[state.trips.chosen];
  const to = state.plan.to;
  const row = (leg, i) => {
    if (leg.walk) {
      const time = duration(leg.minutes);
      const text = i === trip.legs.length - 1 ? `Walk ${time}`
        : i === 0 ? `Walk ${time} to ${leg.to}`
        : /station$/.test(leg.from) && /station$/.test(leg.to) ? `Change platforms, ${time}` : `Walk to ${leg.to}, ${time}`;
      return h("li", { class: "walkstep" }, h("time", null, i === 0 ? clock(leg.start) : ""), h("span", { class: "rail-dots", "aria-hidden": "true" }), h("span", { class: "inline", style: "white-space:normal;gap:8px" }, icon("walk", 17), text));
    }
    const ride = `Ride ${plural(leg.stops, "stop")}, ${duration(leg.minutes)}`;
    return h("li", { class: "ride", style: `--c:${leg.colours.bg}` },
      h("span", null, h("time", null, clock(leg.start)), h("time", null, clock(leg.end))),
      h("span", { class: "track", "aria-hidden": "true" }, h("span", { class: "node" }), h("span", { class: "stem" }), h("span", { class: "node" })),
      h("span", null,
        h("span", { class: "board" }, leg.from),
        h("span", { class: "toward" }, badge(leg.route, leg.colours, true), `Toward ${leg.toward}`),
        leg.agency && h("span", { class: "where" }, `${leg.agency}, not the TTC`),
        leg.via.length
          ? h("details", { open: state.open.get(`${trip.end} ${i}`), ontoggle: (e) => state.open.set(`${trip.end} ${i}`, e.target.open) },
              h("summary", null, ride), h("ul", null, leg.via.map((stop) => h("li", null, h("span", { class: "grow" }, stop.name), stop.time && h("time", null, clock(stop.time))))))
          : h("span", { class: "detail" }, ride),
        h("span", { class: "off" }, `Get off at ${leg.to}`)));
  };
  return {
    size: "half",
    scene: tripScene(trip, `steps ${trip.end}`, true),
    chrome: [backFloat("#options")],
    body: [
      h("div", { class: "pagehead" }, backInline("#options", "iconbtn desk"), heading(duration(trip.minutes), "arrive"), h("span", { class: "span" }, `${clock(trip.start)} – ${clock(trip.end)}`)),
      timeline(trip),
      tripFacts(trip),
      scheduleWarning(trip),
      h("ol", { class: "steps" }, trip.legs.map(row),
        h("li", { class: "endstep" }, h("time", null, clock(trip.end)), h("span", { class: "square", "aria-hidden": "true" }), h("span", null, to.label))),
      sourceNote(),
    ],
  };
}

function notFound() {
  return { size: "auto", scene: idle(), body: message("Not found", "That stop or screen isn’t here.", button("Back to start", state.here ? "#near" : "#welcome")) };
}

function simple(title, text) {
  return () => ({
    size: "auto",
    scene: idle(),
    body: message(title, text, button("Search a place", "#place", { glyph: "search" }), button("Try my location again", null, { soft: true, onclick: locate })),
  });
}

const SCREENS = {
  welcome,
  locating,
  place: () => placeScreen("Search a place", "See departures around any intersection or address."),
  off: () => placeScreen("Location is off", "Search a place, or allow location in your browser settings."),
  lost: () => placeScreen("Couldn’t find you", "Your device didn’t give a location. Search a place instead."),
  outside: simple("You’re outside Toronto", "Maple Mover covers TTC stops only."),
  near,
  stop: stopScreen,
  ride: rideScreen,
  plan: planScreen,
  options,
  steps,
};

/* ---------------------------------------------------------------- shell */

let shown = "";

const keyOf = (el) => el.dataset.k ?? el.getAttribute("href") ?? el.getAttribute("aria-label") ?? el.textContent;

/** `sheetWas` is where the sheet stood, for callers that change its height before redrawing. */
function render(sheetWas) {
  if (state.dragging) return;
  let [name, ...args] = route_();
  if (["near", "stop", "ride"].includes(name) && !state.here) name = "welcome";
  if (["options", "steps"].includes(name) && (!state.plan.to || !state.trips.from)) name = "plan";
  if (name === "steps" && !state.trips.list.length) name = "options";
  if (name === "locating" && !state.locating) name = state.here ? "near" : "welcome";
  const screen = (SCREENS[name] ?? notFound)(...args);

  const same = shown === location.hash;
  const scroll = view.scrollTop;
  const swiped = same ? view.querySelector(".nexts")?.scrollLeft : null;
  const active = document.activeElement;
  const zone = same ? [view, chrome_].find((z) => z.contains(active) && active !== z) : null;
  const focus = zone ? keyOf(active) : null;
  const caret = focus != null && active.type === "text" ? active.selectionStart : null;

  const way = slideWay(shown.slice(1).split("/")[0], name);
  const from = shown ? sheetWas ?? holdSheet(sheet) : innerHeight; // the first screen rises from the bottom
  const before = snapshot(view);
  sheet.style.top = sheet.style.maxHeight = ""; // left over from a drag
  sheet.dataset.size = screen.size;
  if (!same) sheet.dataset.snap = "";
  view.replaceChildren(...screen.body.flat(Infinity).filter(Boolean));
  chrome_.replaceChildren(...(screen.chrome ?? []));

  if (same) view.scrollTop = scroll;
  else view.scrollTop = 0;
  const row = view.querySelector(".nexts");
  // A redraw keeps the swiped position; a new line starts where the vehicle to catch is in view.
  if (row) {
    const current = [...row.children].findIndex((li) => li.hasAttribute("aria-current"));
    row.scrollLeft = swiped ?? (current > 2 ? row.children[current].offsetLeft - row.children[0].offsetLeft : 0);
  }
  if (zone) {
    const again = [...zone.querySelectorAll("a, button, input, h1")].find((el) => keyOf(el) === focus);
    again?.focus({ preventScroll: true });
    if (caret != null) again?.setSelectionRange(caret, caret);
  } else if (!same && shown) view.querySelector("h1")?.focus({ preventScroll: true });
  const fresh = shown !== location.hash;
  shown = location.hash;

  const height = isWide() ? 0 : sheet.offsetHeight;
  document.documentElement.style.setProperty("--sheet-h", `${height}px`);
  play(view, before, fresh, way);
  if (!isWide()) glideSheet(sheet, from, [document.getElementById("credit")], [chrome_.querySelector(".locate")], innerHeight * 0.55);
  const card = chrome_.querySelector(".plancard");
  if (card) document.documentElement.style.setProperty("--card-bottom", `${Math.round(card.getBoundingClientRect().bottom) + 8}px`);
  const top = card ? card.getBoundingClientRect().bottom + 24 : 90;
  const padding = isWide()
    ? { left: 450, top: 60, right: 60, bottom: 60 }
    : { left: 64, right: 70, top, bottom: Math.max(40, Math.min(height + 40, innerHeight - top - 90)) };
  // A resized sheet is a new view of the same map, so it gets its own camera.
  state.map?.show({ ...screen.scene, key: `${screen.scene.key} ${sheet.dataset.snap ?? ""}` }, padding);
}

const SNAPS = ["peek", "", "tall"];
function snapSheet(snap) {
  if (document.activeElement?.tagName === "INPUT") document.activeElement.blur();
  const was = holdSheet(sheet);
  sheet.dataset.snap = snap;
  render(was);
}

/** The sheet follows the grip, then springs to the nearest of its three heights; a tap toggles. */
function wireGrip(grip) {
  let from = null;
  let startTop = 0;
  let dragged = false;
  const release = (moved) => {
    from = null;
    if (!state.dragging) return;
    state.dragging = false;
    if (Math.abs(moved) < 24) return render();
    const at = sheet.dataset.snap === "typing" ? "tall" : sheet.dataset.snap ?? "";
    const next = SNAPS.indexOf(at) + (moved < 0 ? 1 : -1);
    snapSheet(SNAPS[Math.max(0, Math.min(SNAPS.length - 1, next))]);
  };
  grip.addEventListener("pointerdown", (e) => {
    from = e.clientY;
    dragged = false;
    grip.setPointerCapture(e.pointerId);
  });
  grip.addEventListener("pointermove", (e) => {
    if (from == null || (!state.dragging && Math.abs(e.clientY - from) < 8)) return;
    if (!state.dragging) startTop = holdSheet(sheet);
    state.dragging = dragged = true;
    const top = Math.min(innerHeight - 120, Math.max(innerHeight * 0.08, startTop + e.clientY - from));
    sheet.style.maxHeight = "none";
    sheet.style.top = `${top}px`;
    document.documentElement.style.setProperty("--sheet-h", `${innerHeight - top}px`);
  });
  grip.addEventListener("pointerup", (e) => release(from == null ? 0 : e.clientY - from));
  grip.addEventListener("pointercancel", () => release(0));
  grip.addEventListener("click", () => {
    if (dragged) dragged = false;
    else snapSheet(sheet.dataset.snap ? "" : "tall");
  });
}

function go(name, replace = false) {
  const hash = `#${name}`;
  if (location.hash === hash) return render();
  if (replace) {
    history.replaceState(history.state, "", hash);
    onNavigate();
  } else location.hash = hash;
}

function onNavigate() {
  const [name] = route_();
  if (name !== "locating") state.locating = false;
  if (!["place", "off", "lost", "plan"].includes(name)) resetFind();
  if (name !== "plan") {
    state.saving = null;
    state.editing = false;
  }
  render();
  refresh();
}

async function start() {
  try {
    state.data = parseData(await getJSON(new URL("data/stops.json", location.href).href));
  } catch {
    view.replaceChildren(...message("Couldn’t load the stop list", "Check your connection, then try again.", button("Try again", null, { onclick: () => location.reload() })).flat());
    return;
  }
  const saved = stored("mm-place", null);
  if (saved && insideToronto(saved)) state.here = saved;
  history.replaceState({ entry: true }, "", location.hash || (state.here ? "#near" : "#welcome"));

  addEventListener("hashchange", () => {
    resetFind();
    onNavigate();
  });
  // Not while typing: some phones resize when the keyboard opens, and a re-render would close it.
  addEventListener("resize", () => document.activeElement?.tagName !== "INPUT" && render());
  document.addEventListener("visibilitychange", () => !document.hidden && refresh());
  wireGrip(document.getElementById("grip"));
  watchTaps();
  // While a trip field is being typed in, the list sits right under the fields, clear of the keyboard.
  chrome_.addEventListener("focusin", (e) => {
    if (e.target.tagName === "INPUT") sheet.dataset.snap = "typing";
  });
  setInterval(refresh, 30000);
  setInterval(() => (isLive() || route_()[0] === "options") && render(), 10000); // trips count down too

  onNavigate();
  relocateIfAllowed();
  try {
    state.map = await createMap(document.getElementById("map"), state.here ?? DOWNTOWN);
    render();
  } catch (error) {
    console.warn("Map unavailable:", error.message); // arrivals still work without it
  }
}

start();
