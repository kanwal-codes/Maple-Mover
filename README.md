<div align="center">

<img src="icon.svg" alt="" width="72" height="72">

# Maple Mover

**Live TTC departures, timed to your walk to the stop.**

A light, map-first transit app for Toronto. No server, no accounts, no API keys, no build step.

![No API keys](https://img.shields.io/badge/API%20keys-none-1a63e0?style=flat-square)
![No build step](https://img.shields.io/badge/build%20step-none-12141a?style=flat-square)
![Vanilla JS](https://img.shields.io/badge/vanilla%20JS-ES%20modules-d5c82b?style=flat-square&labelColor=12141a)
![Tests](https://img.shields.io/badge/tests-node%20--test-0a7a3c?style=flat-square)

<br>

<img src="docs/hero.png" alt="Maple Mover on a phone: nearby departures, a line with its coming times, trip options, and the leave-at / arrive-by sheet" width="900">

</div>

<br>

## Why

Standing at a corner you want one answer: *do I need to leave now?* Maple Mover puts the vehicle to catch first, in its route's own colour, with the minutes to leave counted from your walk to the stop, over a full-screen map. Everything else sits one tap away.

## Features

<table>
<tr>
<td width="50%" valign="top">

### Departures that fit your walk
Every line predicted within 700 m, one row per route, direction and destination. The one to catch first stands alone; the rest are grouped under their stops. Each says **when to leave on foot**, using real walking times along streets.

</td>
<td width="50%" valign="top">

### Honest about uncertainty
A vehicle with a terminal break still ahead is marked **may slip**. One that hasn't reported for over 90 seconds is greyed, with its age. When the TTC feed is down, the app says so and keeps the last times.

</td>
</tr>
<tr>
<td valign="top">

### One line, one stop
Minutes between now and the vehicle, drawn as a track. Up to six coming times in a **swipeable row**, the vehicle itself on the map, and when it reaches each stop after yours.

</td>
<td valign="top">

### Trip planning
Search by intersection or address, with suggestions as you type, or tap Home or Work. Each option shows its legs as coloured route badges, where and when the first ride leaves, and step-by-step directions.

</td>
</tr>
<tr>
<td valign="top">

### Leave at, or arrive by
Choose **Now**, **Leave at** or **Arrive by**, a day and a time, from one sheet. Trips are planned again around it, and long trips read in hours and minutes.

</td>
<td valign="top">

### Built for phones, works on desktops
A sheet that snaps to three heights over the map on a phone; a side panel on a wide screen. Light only. Motion shows what changed, and falls back to fades when the device asks for reduced motion.

</td>
</tr>
</table>

## Screens

<table>
<tr>
<td align="center" width="25%"><img src="docs/design/2-nearby.png" alt="Nearby departures"><br><sub><b>Nearby</b><br>The departure to catch, then stops around you</sub></td>
<td align="center" width="25%"><img src="docs/design/3-line.png" alt="A line at a stop"><br><sub><b>A line</b><br>When to leave, six coming times, next stops</sub></td>
<td align="center" width="25%"><img src="docs/design/8-plan.png" alt="Planning a trip"><br><sub><b>Plan</b><br>From and to, with suggestions</sub></td>
<td align="center" width="25%"><img src="docs/design/9-options.png" alt="Trip options"><br><sub><b>Trip options</b><br>Legs, times and when to leave</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/design/13-when.png" alt="Leave at or arrive by sheet"><br><sub><b>When</b><br>Now, leave at, or arrive by</sub></td>
<td align="center"><img src="docs/design/10-steps.png" alt="Trip steps"><br><sub><b>Steps</b><br>Every ride, change and walk</sub></td>
<td align="center"><img src="docs/design/5-nearby-tall.png" alt="Nearby with the sheet pulled up"><br><sub><b>Sheet up</b><br>More of the list, less map</sub></td>
<td align="center"><img src="docs/design/11-search.png" alt="Searching for a place"><br><sub><b>Search</b><br>Any intersection or address</sub></td>
</tr>
</table>

<p align="center"><img src="docs/design/12-wide.png" alt="Maple Mover on a wide screen, with the sheet as a side panel" width="900"></p>

## Run it

You need **Python 3** (to serve the files) and **Node 20 or newer** (for the tests).

```bash
git clone https://github.com/kanwal-codes/Maple-Mover.git
cd Maple-Mover
npm start
```

Open <http://localhost:8000>. Browsers only share location on `localhost` or HTTPS, and the app has to be served: opening `index.html` as a file won't work.

```bash
npm test        # the test suite, no dependencies
npm run data    # rebuild data/stops.json from the City of Toronto's TTC schedule
```

## How it works

Everything runs in the browser. There is nothing to deploy but static files, so any static host works.

| File | What's in it |
| --- | --- |
| `index.html`, `style.css` | The single page and its styles |
| `app.js` | Screens, data fetching, navigation |
| `map.js` | The map and what's drawn on it ([MapLibre GL](https://maplibre.org)) |
| `motion.js` | How screens, rows and the sheet move |
| `lib.js` | Logic with no browser dependency, tested in `lib.test.js` |
| `scripts/build_data.py` | Builds `data/stops.json` |
| [`DESIGN.md`](DESIGN.md) | The whole design language: tokens, components, motion, voice |

The stack is plain HTML, CSS and ES modules with the system font. There is no framework, no icon library and no bundler. A strict content security policy limits the page to the few hosts below.

## Data sources

| What | From |
| --- | --- |
| Stops and routes | City of Toronto Open Data, under the [Open Government Licence – Toronto](https://open.toronto.ca/open-data-license/) |
| Live arrivals and vehicles | The TTC's public Umo feed |
| Map | [OpenFreeMap](https://openfreemap.org) © OpenMapTiles, data © OpenStreetMap |
| Address search and suggestions | [Photon](https://photon.komoot.io) (OpenStreetMap data), after a short pause while you type three or more characters |
| Walking times | [Transitous](https://transitous.org), along real streets, asked once per place |
| Trip planning | [Transitous](https://transitous.org) ([sources](https://transitous.org/sources/)), best effort, scheduled or live |

Every source is free and needs no key. Not affiliated with the TTC.

## Limits

- **Arrivals cover the TTC only.** The subway has no live arrival feed, so stations are listed without times. A planned trip can also use other operators the planner knows, such as GO trains, which are labelled.
- **No closures or detours.** The TTC publishes alerts in a form a web page isn't allowed to read, so the app links to [TTC service advisories](https://www.ttc.ca/service-advisories), and planned trips can run through a closed stretch.
- **Toronto only.** Place search is limited to the Toronto area.

## Privacy

Nearby stops are worked out in the browser. The place you're viewing, including your position when you use it, is sent to Transitous to time the walks to those stops. Whatever you type into a search box is sent to Photon to suggest addresses. The start and end of a trip you plan are sent to Transitous, and the map and arrival requests show those services which area you're looking at.

Your last place, recent destinations, Home and Work are kept in the browser's local storage. Nothing is sent to a server of ours, because there isn't one.

## Before publishing

Transitous is meant for free, open-source, non-commercial apps with light use. Before this goes on a public site, the repository needs an open-source licence and the site needs a way to contact you. It has neither yet.
