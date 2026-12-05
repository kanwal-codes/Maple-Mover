import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { departures, findIntersection, minutesLeft, nearest, parseData, parsePredictions } from "./lib.js";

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
    ["near", ["504|East"]],
    ["far", ["504|West"]],
  ]);
  assert.equal(minutesLeft(board[0].services[0].times[0].time, now), 0);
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
