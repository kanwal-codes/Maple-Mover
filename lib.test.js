import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  clock, decodeLine, departures, findIntersection, insideToronto, leaveBy, minutesLeft, nearest,
  duration, parseCalls, parseData, parsePredictions, parseRouteStops, stopsAfter, parseTrip, parseVehicles, parseWalks, placeKey, routeColours, slideWay, staleMinutes, stopLabel, tagOffsets, walkMinutes,
} from "./lib.js";

const data = parseData(JSON.parse(readFileSync(new URL("./data/stops.json", import.meta.url))));
const kingAndYonge = { lat: 43.649, lon: -79.3776 };
const now = 1_000_000_000_000;
const at = (seconds) => String(now + seconds * 1000);

test("finds the closest stops first, inside the radius", () => {
  const found = nearest(data.stops, kingAndYonge, { radius: 700, limit: 10 });
  assert.equal(found.length, 10);
  assert.ok(found[0].distance < 100);
  assert.ok(found.every((s, i) => i === 0 || s.distance >= found[i - 1].distance));
  assert.equal(nearest(data.stops, { lat: 45.42, lon: -75.69 }, { radius: 700 }).length, 0);
});

test("reads every direction, whether the feed sends one item or a list", () => {
  const list = parsePredictions({
    predictions: {
      routeTag: "304",
      direction: [
        { title: "East - 304c King Bus towards Distillery", prediction: [{ epochTime: at(6) }, { epochTime: at(500) }] },
        { title: "West - 304 King towards Dundas West Station", prediction: { epochTime: at(240) } },
      ],
    },
  });
  assert.deepEqual(list.map((p) => [p.heading, p.destination]), [
    ["East", "Distillery"],
    ["East", "Distillery"],
    ["West", "Dundas West Station"],
  ]);
  assert.deepEqual(parsePredictions({ predictions: { routeTag: "1", dirTitleBecauseNoPredictions: "x" } }), []);
  assert.deepEqual(parsePredictions({ Error: { content: "not valid" } }), []);
});

test("flags times that may slip, and vehicles that have gone quiet", () => {
  const [a, b] = parsePredictions({
    predictions: { routeTag: "503", direction: { title: "East - 503 towards X", prediction: [{ epochTime: at(60), affectedByLayover: "true" }, { epochTime: at(90) }] } },
  });
  assert.deepEqual([a.slips, b.slips], [true, false]);
  const [fresh, quiet] = parseVehicles({ vehicle: [{ id: "1", secsSinceReport: "18" }, { id: "2", secsSinceReport: "200" }] }, now);
  assert.deepEqual([staleMinutes(fresh.seen, now), staleMinutes(quiet.seen, now)], [0, 3]);
});

test("keeps due vehicles and lists each route once, at the nearest stop", () => {
  const p = (route, heading, seconds) => ({ route, heading, destination: "d", time: Number(at(seconds)) });
  const board = departures(
    [
      { stop: { id: "near" }, predictions: [p("504", "East", 500), p("504", "East", 6)] },
      { stop: { id: "far" }, predictions: [p("504", "East", 20), p("504", "West", 90), p("501", "East", -120)] },
    ],
    now,
  );
  assert.deepEqual(board.map((b) => [b.stop.id, b.services.map((s) => s.key)]), [
    ["near", ["504|East|d"]],
    ["far", ["504|West|d"]],
  ]);
  assert.equal(minutesLeft(board[0].services[0].times[0].time, now), 0);
});

test("keeps six coming times for each line", () => {
  const predictions = [70, 10, 20, 30, 40, 50, 60].map((s) => ({ route: "511", heading: "South", destination: "d", time: Number(at(s)) }));
  const [group] = departures([{ stop: { id: "a" }, predictions }], now);
  assert.deepEqual(group.services[0].times.map((p) => p.time), [10, 20, 30, 40, 50, 60].map((s) => Number(at(s))));
});

test("lists the stops after yours and when your vehicle reaches them", () => {
  const route = parseRouteStops({ route: {
    stop: [1, 2, 3].map((n) => ({ tag: `t${n}`, stopId: `${n}`, title: `Stop ${n}` })),
    direction: { tag: "511_0_511am", title: "South", stop: [1, 2, 3].map((n) => ({ tag: `t${n}` })) },
  } });
  assert.deepEqual(stopsAfter(route, "2", { dirTag: "511_0_511", title: "South" }).map((s) => s.id), ["3"]);
  assert.deepEqual(stopsAfter(route, "2", { dirTag: "other", title: "North" }), []);
  const p = (vehicle, seconds) => ({ vehicle, seconds: `${seconds}` });
  const calls = parseCalls({ predictions: [
    { stopTag: "t3", direction: { title: "South - x", prediction: [p("7", 900), p("8", 100), p("7", 300), p("7", 10)] } },
    { stopTag: "t4", direction: { title: "South - x", prediction: p("8", 400) } },
  ] }, "7", now + 200000, now);
  assert.deepEqual([...calls], [["t3", now + 300000]]);
});

test("leaves out vehicles that end their trip at your station", () => {
  const p = (destination, departs) => ({ route: "511", heading: "North", destination, departs, time: Number(at(60)) });
  const keys = (name, ...predictions) => departures([{ stop: { id: "a", name }, predictions }], now).flatMap((g) => g.services.map((s) => s.key));
  assert.deepEqual(keys("Bathurst Station at Bay 6", p("Bathurst Station", false)), []);
  assert.deepEqual(keys("Bathurst Station at Bay 6", p("Bathurst Station", true)), ["511|North|Bathurst Station"]);
  assert.deepEqual(keys("Bathurst St at Lennox St", p("Bathurst Station", false)), ["511|North|Bathurst Station"]);
  assert.deepEqual(keys("Scarborough Centre Station at Bus Bay 12", p("Kennedy Stn via Scarborough Centre Stn", false)).length, 1);
});

test("writes long trips in hours and minutes", () => {
  assert.deepEqual([5, 59, 60, 115, 180].map(duration), ["5 min", "59 min", "1 h", "1 h 55 min", "3 h"]);
});

test("resolves intersections from stop names", () => {
  for (const query of ["King and Yonge", "yonge & king", "King St W at Yonge St"]) {
    const place = findIntersection(data.stops, query);
    assert.ok(nearest([place], kingAndYonge)[0].distance < 200, query);
  }
  assert.ok(findIntersection(data.stops, "Queen and Spadina"));
  assert.equal(findIntersection(data.stops, "100 Queen St W"), null);
  assert.equal(findIntersection(data.stops, "CN Tower"), null);
  assert.equal(findIntersection(data.stops, "Nowhere and Nothing"), null);
});

test("keeps two branches of a route on separate rows", () => {
  const p = (destination, seconds) => ({ route: "504", heading: "East", destination, time: Number(at(seconds)) });
  const [first] = departures([{ stop: { id: "a" }, predictions: [p("Distillery", 60), p("Broadview Station", 120)] }], now);
  assert.deepEqual(first.services.map((s) => s.destination), ["Distillery", "Broadview Station"]);
});

test("reads destinations the feed writes oddly", () => {
  const read = (title) => parsePredictions({ predictions: { routeTag: "1", direction: { title, prediction: { epochTime: at(60) } } } })[0].destination;
  assert.equal(read("West - 14 Glencairn Towards Caledonia"), "Caledonia");
  assert.equal(read("East - 121 Esplanade-River Towards Hennick Bridgepoint Hospital"), "Hennick Bridgepoint Hospital");
  assert.equal(read("West - 121 Esplanade-River Towards Union Station"), "Union Station");
  assert.equal(read("South - 337s Islington Short Turn"), "Islington Short Turn");
  assert.equal(read("North - 345 Kipling Towards Steeles"), "Steeles");
  assert.equal(read("South - 345 Kipling Towards Long Branch"), "Long Branch");
});

test("counts from the feed's countdown when the phone's clock is wrong", () => {
  const json = { predictions: { routeTag: "504", direction: { title: "East - 504 King towards X", prediction: { epochTime: at(600), seconds: "300" } } } };
  assert.equal(parsePredictions(json, now - 3_600_000)[0].time, now - 3_600_000 + 300_000);
});

test("uses routed walking times, rounded up, and never runs short without them", () => {
  const places = [{ lat: 1, lon: 2 }, { lat: 3, lon: 4 }];
  const walks = parseWalks([{ duration: 81 }, {}], places);
  assert.deepEqual([walks.get(placeKey(places[0])), walks.has(placeKey(places[1]))], [2, false]);
  assert.deepEqual([walkMinutes(10), walkMinutes(560)], [1, 11]);
});

test("says when to leave, and which vehicles are already too close", () => {
  assert.deepEqual(leaveBy([1, 4, 7], 1), { missed: [], ride: [1, 4, 7], wait: 0 });
  assert.deepEqual(leaveBy([0, 4, 6], 1), { missed: [0], ride: [4, 6], wait: 3 });
  assert.deepEqual(leaveBy([2, 3], 5), { missed: [2, 3], ride: [], wait: null });
});

test("shortens stop names without breaking streets like St Clair", () => {
  assert.deepEqual(stopLabel("King St West at Yonge St East Side - King Station"), { name: "King at Yonge", side: "east side" });
  assert.equal(stopLabel("St Clair Ave West at Bathurst St").name, "St Clair at Bathurst");
  assert.equal(stopLabel("King Station - Northbound Platform").name, "King station");
});

test("formats times for Toronto, whatever the device's zone", () => {
  assert.equal(clock(Date.parse("2026-12-07T13:15:00Z")), "8:15");
  assert.equal(clock(Date.parse("2026-07-07T17:05:00Z")), "1:05");
  assert.deepEqual(routeColours("ED1C24", "FFFFFF"), { bg: "#cf101a", fg: "#FFFFFF" });
  assert.deepEqual(routeColours("red;background:url(x)", "1"), { bg: "#cf101a", fg: "#FFFFFF" });
  assert.ok(insideToronto(kingAndYonge));
  assert.ok(!insideToronto({ lat: 45.42, lon: -75.69 }));
});

test("turns a planned trip into walk and ride steps", () => {
  // The polyline format's documented example, at precision 5.
  assert.deepEqual(decodeLine("_p~iF~ps|U_ulLnnqC", 5), [[-120.2, 38.5], [-120.95, 40.7]]);
  const leg = (mode, from, to, startTime, endTime, extra = {}) => ({
    mode, startTime, endTime, from: { name: from }, to: { name: to }, legGeometry: { points: "", precision: 6 }, ...extra,
  });
  const trip = parseTrip({
    startTime: "2026-12-07T13:17:00Z",
    endTime: "2026-12-07T14:10:00Z",
    legs: [
      leg("WALK", "START", "King Station - Northbound Platform", "2026-12-07T13:17:00Z", "2026-12-07T13:19:00Z"),
      leg("SUBWAY", "King Station - Northbound Platform", "Sheppard-Yonge Station - Northbound Platform", "2026-12-07T13:19:00Z", "2026-12-07T13:46:00Z", {
        routeShortName: "1", routeColor: "d5c82b", routeTextColor: "000000", headsign: "Line 1 (Yonge-University) towards Finch Station",
        intermediateStops: new Array(12).fill({}), realTime: false,
      }),
    ],
  });
  assert.equal(trip.minutes, 53);
  assert.equal(trip.live, false);
  assert.deepEqual([trip.legs[0].walk, trip.legs[0].minutes, trip.legs[0].to], [true, 2, "King station"]);
  assert.deepEqual([trip.legs[1].route, trip.legs[1].toward, trip.legs[1].stops], ["1", "Finch", 13]);
  const [go] = parseTrip({
    startTime: "2026-12-07T13:20:00Z",
    endTime: "2026-12-07T13:50:00Z",
    legs: [leg("REGIONAL_RAIL", "Union Station GO", "Rouge Hill GO", "2026-12-07T13:20:00Z", "2026-12-07T13:50:00Z", { agencyName: "GO Transit", routeShortName: "LE", headsign: "Union Station GO 13:20 - Oshawa GO 14:23" })],
  }).legs;
  assert.deepEqual([go.agency, go.route, go.toward], ["GO Transit", "GO LE", "Oshawa GO"]);
});

test("a screen slides in from the side that says which way you went", () => {
  assert.equal(slideWay("near", "ride"), 1);
  assert.equal(slideWay("steps", "options"), -1);
  assert.equal(slideWay("stop", "plan"), 0);
  assert.equal(slideWay("", "near"), 0);
  assert.equal(slideWay("welcome", "place"), 0);
});

test("trip map labels read inward, and neighbours lift and drop apart", () => {
  const boards = [[-79.377, 43.649], [-79.380, 43.645], [-79.453, 43.657], [-79.449, 43.652]];
  const route = [...boards, [-79.463, 43.646]]; // ends west, south of every western stop
  const [king, union, west, howard] = tagOffsets(boards, ["King", "Union", "Dundas West", "Howard"], route);
  assert.ok(king[0] < 0 && union[0] < 0 && west[0] > 0 && howard[0] > 0);
  assert.deepEqual([king[1], union[1], west[1], howard[1]], [-14, 14, -14, 0]);
});
