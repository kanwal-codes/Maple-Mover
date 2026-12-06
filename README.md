# Maple Mover

Live TTC departures around you, timed to your walk to the stop. A static web app: no server, no accounts, no API keys, no build step.

## Run it

```bash
npm start
```

Open http://localhost:8000. Browsers only share location on `localhost` or HTTPS, and the app has to be served: opening `index.html` as a file won't work.

## Test it

```bash
npm test
```

## Update the stop list

Rebuilds `data/stops.json` from the City of Toronto's TTC schedule download.

```bash
npm run data
```

## What it does

- Departures for every line predicted at a stop within 700 m (vehicles ending their trip at that station are left out), one row per route, direction and destination, with when to leave on foot. The one to catch first stands alone and the rest are grouped under their stops. A long list starts with 12 and a "Show all" button
- One stop, or one line: when to leave, drawn as the minutes between now and the vehicle, up to six coming times in a swipeable row, the vehicle you're waiting for on the map, and when it reaches each stop after yours
- Says when a time is less certain: a vehicle with a terminal break still ahead of it is marked "may slip", and a vehicle that hasn't reported for over 90 seconds is greyed, with its age
- Search by intersection or address, with suggestions as you type, and one-tap Home and Work
- Every stop nearby on request, and the stops beside the one you're looking at, with the lines the schedule has calling there
- Trip planning, with each option drawn as a timeline with where and when the first ride leaves, and step-by-step directions with the time at every stop you ride through

Arrivals cover Toronto's TTC only. The subway has no live arrival feed, so stations are listed without times. A planned trip can also use other operators the planner knows, such as GO trains, which are labelled.

It doesn't know about closures or detours. The TTC publishes alerts in a form a web page isn't allowed to read, so the app links to [TTC service advisories](https://www.ttc.ca/service-advisories) instead, and planned trips can run through a closed stretch.

## Files

| File | What's in it |
| --- | --- |
| `index.html`, `style.css` | The single page and its styles |
| `app.js` | Screens, data fetching, navigation |
| `map.js` | The map and what's drawn on it |
| `motion.js` | How screens, rows and the sheet move. Turned off or reduced to fades when the device asks for reduced motion |
| `lib.js` | Logic with no browser dependency, tested in `lib.test.js` |
| `scripts/build_data.py` | Builds `data/stops.json` |

## Data sources

| What | From |
| --- | --- |
| Stops and routes | City of Toronto Open Data, under the [Open Government Licence – Toronto](https://open.toronto.ca/open-data-license/) |
| Live arrivals and vehicles | The TTC's public Umo feed |
| Map | [OpenFreeMap](https://openfreemap.org) © OpenMapTiles, data © OpenStreetMap |
| Address search and suggestions | [Photon](https://photon.komoot.io) (OpenStreetMap data), after a short pause while you type three or more characters |
| Walking times | [Transitous](https://transitous.org), along real streets, asked once per place |
| Trip planning | [Transitous](https://transitous.org) ([sources](https://transitous.org/sources/)), best effort, scheduled or live |

Not affiliated with the TTC.

## Privacy

Nearby stops are worked out in the browser. The place you're viewing, including your position when you use it, is sent to Transitous to time the walks to those stops. Whatever you type into a search box is sent to Photon to suggest addresses. Your last place, recent destinations, Home and Work are kept in the browser's local storage. The start and end of a trip you plan are sent to Transitous, including your position or a saved place when you use it, and the map and arrival requests show those services which area you're looking at.

## Before publishing

Transitous is meant for free, open-source, non-commercial apps with light use. Before this goes on a public site, the repository needs an open-source licence and the site needs a way to contact you. It has neither yet.
