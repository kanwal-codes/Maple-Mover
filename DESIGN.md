---
name: "Maple Mover"
description: "A light, map-first TTC app: live departures timed to your walk to the stop."
colors:
  ink: "#12141a"
  muted: "#5a616e"
  surface: "#ffffff"
  sheet-grey: "#f1f2f4"
  hairline: "#e8eaee"
  grabber: "#cdd1d8"
  skeleton: "#e9ebee"
  row-hover: "#f7f8f9"
  location-blue: "#1a63e0"
  walk-line-blue: "#1a6cf0"
  selection-blue: "#cfe0fb"
  go-green: "#067040"
  warn-amber: "#7d4a00"
  warn-wash: "#fdf0d5"
  warn-on-ink: "#ffd48a"
  walk-dot-grey: "#a9afba"
  stale-grey: "#6b7280"
  route-red: "#cf101a"
  route-green: "#00753b"
  route-yellow: "#d5c82b"
  route-purple: "#a300a3"
  logo-tile: "#fff7f4"
  logo-leaf: "#ff2331"
  map-land: "#f1f1ed"
  map-water: "#a6d1f4"
  map-park: "#c6e8c0"
  map-building: "#e3e1db"
  map-road-edge: "#d3d5d2"
  map-highway: "#ffdf8a"
  map-highway-edge: "#e6bd56"
  map-rail: "#bfc2c7"
  map-label: "#565c66"
typography:
  hero:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "44px"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  numeral-lead:
    fontSize: "44px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
  numeral:
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
  title:
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  destination:
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.005em"
  button:
    fontSize: "16px"
    fontWeight: 600
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.35
  badge:
    fontSize: "14px"
    fontWeight: 700
  caption:
    fontSize: "12px"
    fontWeight: 400
  caption-strong:
    fontSize: "12px"
    fontWeight: 600
  badge-small:
    fontSize: "12px"
    fontWeight: 700
  map-credit:
    fontSize: "9.5px"
    fontWeight: 400
rounded:
  sheet: "28px"
  card: "24px"
  search: "20px"
  control: "18px"
  inset: "16px"
  shortcut: "14px"
  badge: "10px"
  badge-small: "8px"
  capsule: "999px"
spacing:
  tight: "4px"
  small: "8px"
  between-cards: "12px"
  gutter: "16px"
  inside-card: "20px"
  block: "24px"
  before-section: "28px"
components:
  sheet:
    backgroundColor: "{colors.sheet-grey}"
    rounded: "{rounded.sheet}"
    padding: "4px 16px 24px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "0 20px"
  departure-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "14px 20px"
  lead-card:
    rounded: "{rounded.card}"
    padding: "18px 20px"
  line-header:
    rounded: "{rounded.card}"
    padding: "20px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    height: "52px"
  button-soft:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    height: "52px"
  button-more:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "48px"
  search-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.search}"
    height: "56px"
  field:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "52px"
  route-badge:
    typography: "{typography.badge}"
    rounded: "{rounded.badge}"
    padding: "0 8px"
    height: "28px"
  route-badge-small:
    typography: "{typography.badge-small}"
    rounded: "{rounded.badge-small}"
    height: "24px"
  float-control:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    height: "48px"
  time-tile:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "18px 8px 14px"
  time-tile-current:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.card}"
  trip-option:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "20px"
  timeline-chip:
    rounded: "{rounded.badge}"
    padding: "0 8px"
    height: "30px"
  offline-banner:
    backgroundColor: "{colors.warn-wash}"
    textColor: "{colors.warn-amber}"
    rounded: "{rounded.card}"
  trip-warning:
    backgroundColor: "{colors.warn-wash}"
    textColor: "{colors.warn-amber}"
    rounded: "{rounded.control}"
    padding: "14px 20px"
  plan-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.sheet}"
    padding: "10px"
---

# Design System: Maple Mover

> **Read this first.** Written on 2026-12-05 from the working tree on branch `rebuild/static-web-app`, which was not yet committed. This describes what the code does today. **The current look has not been approved by the owner** (see [Decision history](#decision-history)). Where this file and the code disagree, the code is what ships; fix whichever is wrong.
>
> Screenshots of every screen are in [`docs/design/`](docs/design/) (see [Screenshots](#screenshots)).

## Overview

**Creative North Star: "The map shows where, the sheet says when."**
(This phrase was derived from the owner's feedback while writing this file. They have not confirmed it.)

Maple Mover is a maps transit app for Toronto in the family of Google Maps, Apple Maps, Transit, Uber and Lyft. A full-screen map is always behind everything. A rounded grey sheet rises over its lower part and holds white cards. The rider is usually standing outside, on a phone, with one question: *do I need to leave now?* The answer is the largest, most coloured thing on the screen.

The look is light, calm and rounded. Almost everything is white, grey and near-black, so colour can carry meaning: a route's own TTC colour says which line, blue says you and your walk, green says go and live, amber says this may not be accurate. The one rich surface is the departure to catch, filled with its route's colour and deepening gently towards one corner.

Polish comes from spacing, type hierarchy, corner curves and motion that shows what changed. It does not come from decoration. Information is added where it helps a rider decide, never to fill space.

**Key Characteristics:**

- The map is on every screen; the interface floats on it or rises from it.
- Light theme only. The page declares itself light.
- White cards on a grey sheet, with generous rounded corners that step down with size.
- Big, tight numerals for minutes; quiet grey captions around them.
- Colour comes from transit data and status, not from a brand accent.
- One gradient surface at most on a screen.
- Motion answers an action or a data change.
- System font, no build step, no UI framework, no icon library.

## Colors

A neutral interface with data-driven colour. There is **no brand accent**: the action colour is ink.

### Primary

- **Ink** (`#12141a`): text, primary buttons, the selected time tile, the destination marker, the stop you are walking to.
- **Route colour** (dynamic): each line's published TTC colour, passed to a component with the text colour that reads on it. Used for badges, the lead card, the line header, route lines on the map, ride segments in the steps and the next-stops rail.

### Secondary

- **Location Blue** (`#1a63e0`): the rider's position, the walk, text links such as "Alerts", the focus ring, the text caret.
- **Walk Line Blue** (`#1a6cf0`): the dotted walking line on the map only.
- **Go Green** (`#067040`): "Leave now", the time to leave on a trip, the small live-signal mark above a minute count.
- **Warn Amber** (`#7d4a00`) on **Warn Wash** (`#fdf0d5`): "may slip", feed trouble, scheduled-times warnings. On the ink time tile the amber becomes **Warn on Ink** (`#ffd48a`).

### Neutral

- **Surface** (`#ffffff`, written `#fff` in CSS): cards, floating controls, the plan card.
- **Sheet Grey** (`#f1f2f4`): the sheet behind the cards, and the fill of inset fields and walk chips.
- **Muted** (`#5a616e`): secondary text and icons.
- **Hairline** (`#e8eaee`): dividers inside cards, the inset outline of a search field.
- **Grabber** (`#cdd1d8`), **Skeleton** (`#e9ebee`), **Row Hover** (`#f7f8f9`), **Selection Blue** (`#cfe0fb`).
- **Walk Dot Grey** (`#a9afba`): the dotted rail beside a walking step.
- Translucents: map-credit backing `rgba(255, 255, 255, .82)`, float shadow `rgba(18, 20, 26, .14)`, blue halo `rgba(26, 99, 224, .14)` to `.2`.

### Route colour handling

Feed colours are darkened where white text would not read, and anything that is not six hex digits is replaced.

| Feed value | Shown as | Text |
| --- | --- | --- |
| `ED1C24` (TTC red, also the fallback) | `#cf101a` | white |
| `00A651` (900-series express buses) | `#00753b` | white |
| `D5C82B` (Line 1) | `#d5c82b` | `#111318` |
| `B300B3` (Line 4) | `#a300a3` | white |
| any other valid value, such as `008000` (Line 2) or `0054A6` (300-series night buses) | as published | published, else white |

A vehicle that has stopped reporting is drawn in **Stale Grey** (`#6b7280`) instead of its route colour.

### Named Rules

**The Colour Means Something Rule.** Blue is you and your walk. Green is go and live. Amber is doubt. Route colour is a line. Do not use any of these for decoration.

**The One Gradient Rule.** At most one gradient surface per screen: the lead departure card, or the header of a line's screen. It runs at 150 degrees, holds the route colour to 30%, then mixes towards 20% black. Stop, planning and trip screens have none. When the TTC feed is down, Nearby has no lead card and therefore no gradient.

## Typography

**Font:** the system stack, `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`. No web fonts are loaded.

**Character:** plain and native. Hierarchy comes from size jumps and three weights (400, 600, 700), with negative tracking on large text so it reads as one shape.

### Hierarchy

| Role | Size / weight | Tracking, line | Used for |
| --- | --- | --- | --- |
| Hero | 44 / 700 | -0.035em, 1.02 | "Know when to leave." on welcome |
| Lead numeral | 44 / 700 | -0.03em, 1 | minutes on the lead card |
| Numeral | 32 / 700 | -0.03em, 1 (verdict 1.1) | other minute counts, the leave verdict, trip duration |
| Title | 20 / 700 | -0.015em, 1.2 | screen headings, lead destination, line header, route number in the header |
| State title | 20 / 700 | -0.01em | headings of empty and error screens |
| Later clock | 20 / 600, muted | | a clock time shown when live minutes are unavailable |
| Destination | 16 / 600 | -0.005em, 1.25 | "East to Distillery", row names |
| Action | 16 / 600 or 700 | | buttons, search bar, section headings, boarding stop, lead status |
| Body | 14 / 400 to 700 | line 1.35 | default; status lines are 600, badges 700 |
| Lead-in | 16 / 400, muted | line 1.5 | the paragraph under the hero |
| Caption | 12 / 400 or 600, muted | | stop side and walk, "then 24, 30", units, notes |
| Map credit | 9.5 / 400 | | map attribution only; the one size outside the scale |

### Named Rules

**The One Big Number Rule.** The minutes are the answer, so they are the biggest thing in their card. 44 appears once on a screen.

**The Tabular Where Stacked Rule.** Times that stack in a column use tabular figures. Large single counts use proportional figures, because tabular spacing pulls "11" apart.

**The Sentence Case Rule.** Sentence case everywhere. No all-caps labels and no eyebrow labels.

## Layout

### The two layers

1. **Map**, fixed, full screen. Behind it the page colour is the map's land colour, which is also what Safari paints behind the status bar.
2. **Sheet**, fixed to the bottom, above the map. A few controls float on the map outside the sheet.

### Sheet states (phones)

| State | Top edge | When |
| --- | --- | --- |
| auto | fits content, at most 82dvh tall | welcome, short state screens, a line with nothing to list |
| half | 45dvh | the default for working screens |
| tall | the larger of 10dvh and 96px plus safe area | pulled up; keeps room for the place chip and map credit |
| peek | 152px (plus safe area) above the bottom | pushed down to see the map |
| typing | just under the floating plan card | while a trip field has focus |

- The grip is a 24px strip with a 36 by 4 bar that widens to 56 while pressed.
- The sheet follows the finger, then moves one state in the drag direction if it moved at least 24px. A tap toggles tall.
- Content scrolls inside the sheet and fades out over the bottom 20px instead of being cut.
- Sheet padding is 4px top, 16px sides, 24px plus safe area at the bottom.
- The locate button rides the sheet's edge up to the half-height position (55% of the screen high). A taller sheet slides over it; pulling back down, it surfaces and rides the edge again once the sheet drops below it. While typing, the locate button and map credit are hidden.

### Floating chrome

- Top left, 16px in: back button, or the place chip on Nearby.
- Trip screens: back button, then a trip pill from 76px to 16px from the right.
- Planning: a plan card with the From and To fields, 8px from the top and sides.
- Locate button: 16px from the right, 24px above the sheet, never higher than 24px above the half-height sheet.
- Map credit: bottom left, 8px above the sheet.

### Spacing

The base rhythm is fours: **20 inside a card, 12 between cards, 16 from the screen edge**, and a clearly larger gap before a new section (28px above a section heading, 12px below, indented 8px). Optical exceptions exist and are intentional enough to keep: departure rows pad 14, the lead card 18, a time tile 18 over 14, small gaps of 2, 3, 6 and 10.

Row heights: place rows at least 64, station rows 68, stop rows 72, next-stop and walking rows 48.

### Wide screens (800px and up)

The sheet becomes a 400px side panel, 16px from the top and left, fully rounded, scrolling inside. The grip and phone-only floating controls disappear; back buttons, the brand row and the place chip move inside the panel. The map camera keeps 450px clear on the left. Locate sits bottom right. See [`12-wide.png`](docs/design/12-wide.png).

## Elevation & Depth

Depth is soft and shallow. Cards barely lift; things that float over the map lift more. There are no coloured glows and no hard borders.

### Shadow Vocabulary

| Name | Value | On |
| --- | --- | --- |
| Card | `0 1px 2px rgba(18,20,26,.06), 0 6px 16px -8px rgba(18,20,26,.1)` | every card, the search bar, soft buttons, time tiles |
| Sheet | `0 -8px 32px rgba(18,20,26,.14)` | the sheet's top edge |
| Float | `0 4px 16px rgba(18,20,26,.14)` | back, place chip, trip pill, locate |
| Plan card | `0 8px 24px rgba(18,20,26,.14)` | the floating From/To card |
| Side panel | `0 12px 40px rgba(18,20,26,.14)` | the wide-screen panel |
| Marker | black at .2 to .35, 1 to 4px offset | map markers, stronger for larger ones |

Insets stand in for borders: a 1px hairline inset on a search field, a 2px ink inset when focused.

## Shapes

**Corners step down with size.** Sheet and plan card 28. Cards, lead card, line header, time tiles, banner 24. Search bar 20. Buttons, fields and the trip warning 18. Things nested inside those 16 (route number in the line header, time buttons, banner button, unfolded stop list). Search-bar shortcut 14. Route badges and timeline chips 10, small badges 8. Tiny squares (the destination mark) 3 or 4.

**Floating means round.** Anything that floats directly on the map is a capsule or a circle. The one exception is the plan card, which holds fields and takes the sheet's 28 corners.

**Lines have a language.** A walk is dotted. A ride is a solid line in its route colour. Stops on a line are rings. You are a filled blue dot with a halo. A destination is a rounded square.

## Components

### Buttons

- **Primary:** full width, 52px, ink with white 16/600 text, optional leading icon. One per screen, usually.
- **Soft:** same shape, white with the card shadow. On the welcome sheet it also gets a hairline inset.
- **More:** 48px, 14px text, 12px above it: "Show all 19 lines", "All 54 stops nearby".
- **Quiet:** text only in blue, such as "Edit".
- **Press:** gives to 97% in 80ms and returns over 250ms. Keyboard focus is a 3px blue outline offset by 2px.

### Inputs / Fields

- **Search bar ("Where to?"):** 56px white card with a search icon and 16/600 label. Saved Home and Work appear as 40px grey square shortcuts at its right.
- **Search field:** 52px, white, hairline inset, 2px ink inset on focus. Placeholder in muted. While it holds text, a 36px cross sits at its right end and empties it without closing the keyboard. Typing three or more characters lists suggested addresses under the fields after a short pause; they are drawn in place, so the keyboard stays up. Autocorrect and spellcheck are off, because phone keyboards were cutting place names.
- **Plan card:** back button, two stacked fields (blue dot for From, ink square for To), swap button. Fields here are grey and turn white with an ink inset on focus.
- **Shortcuts (planning):** a wrapping row of 44px white buttons: "Set home" / "Home", "Set work" / "Work", then "Edit" once something is saved. While Home or Work is being set, its button turns ink. There is no time choice here.
- **Time pill and time sheet (trip options):** above the options, a small white pill (40px high, fully rounded, 14px type) with a clock, the current choice and a chevron: "Leave now", or "Leave at 11:30 p.m. · tomorrow" / "Arrive by 11:40 PM · Tue, Dec 8". Tapping it raises a modal sheet from the bottom over a dimmed map (a centred 400px card on wide screens): a three-way switch (Now, Leave at, Arrive by; chosen is ink), a swipeable row of the next 14 days (64×72 white tiles, chosen is ink, first is "Today"), the platform's time field set large (44px, bold) on a white card, and Cancel / Set. The day row and time are always shown; on "Now" they hold today and the current minute, and touching either flips the switch to "Leave at". Picking "Now" again resets them to the current date and time. Nothing changes until Set, which plans the trips again; Cancel, the dimmed area and Esc close it unchanged. It rises in 380ms and sinks in 200ms (instant with reduced motion).

### Chips

- **Route badge:** route number, bold, on its route colour; at least 48 by 28, or 32 by 24 when small.
- **Place chip:** floating capsule with a haloed blue dot, the place name in bold and a down chevron. Tapping it opens the From / To planner with this place as the start.
- **Trip pill:** floating capsule reading origin, chevron, **destination**; text truncates with an ellipsis.
- **Timeline chips:** 30px high, at least 36 wide, 4px apart. Walks are grey with a walking figure and minutes; rides are route-coloured with the number. A short trip shares the width in proportion to minutes. With more than three rides, or more than six pieces, chips take their natural width and the walks between rides are left to the steps.

### Cards / Containers

- **Every list is one white card** with hairlines between rows: places, stops, stations, next stops, steps, the lines at a stop.
- **Place row:** 36px grey circle with a pin, name at 16/600, optional 12px detail.
- **Stop card (Nearby):** a caption header (stop name bold, side and walk time in 12px muted, chevron) over that stop's departure rows. The stop and walk are said once.
- **Departure row:** a three-column grid of badge (52px), destination and time. Second line: leave status on the left, "then 24, 30" on the right. Third line only when needed: "May slip: terminal break first" in amber. The divider starts under the destination (84px in) and stops 20px short of the right edge.
- **Stop row (all stops):** name, side and distance, then small badges for the lines the schedule has calling there.
- **Station row:** line badge, name, walk time, "Alerts" link. The section is labelled "no live times".
- **Trip option:** duration at 32 with the clock range opposite; the timeline; a hairline; the leave text in bold (green while still ahead) followed by where and when the first ride leaves.
- **Offline banner:** amber card with an icon, "Can’t reach the TTC", the age of the last data and a 44px ink "Retry".
- **Trip warning:** amber note with a "TTC alerts" link.
- **Skeleton:** four 96px white cards with grey bars, pulsing gently.

### Navigation

- **Back:** a 48px floating circle on phones; a 44px plain icon button inside the panel on wide screens. It behaves as browser back, except on the screen the app was opened on, where it goes to that screen's parent.
- **Locate:** a floating circle with a navigation arrow.
- There is no tab bar and no menu. Nearby is home; everything else is reached by tapping a thing.

### Icons

Drawn inline on a 24 unit grid: outline strokes (2 by default, up to 2.6 at small sizes), round caps and joins, current text colour, 11 to 24px. The app mark ([`icon.svg`](icon.svg)) is a maple leaf in a red gradient (`#ff2331` to `#a1001a`) on a warm white rounded square. Inside the leaf a white route line runs from a start ring to a location pin, over a white tram: Canada and transit in one shape. It is one flat vector with no shadow, so it stays readable from 16 to 72px.

### Signature Component: the departure to catch

The first card on Nearby. It is the only departure that stands alone.

- Filled with the route gradient; all text in the route's text colour.
- Top row: a white badge with the route number (32 high, at least 56 wide), and the minutes at 44 on the right with "min" and the live mark.
- Then the destination at 20/700, the stop and walk in 12px, and a bottom row with "Leave now" or "Leave in 3 min" at 16/700 and "then 2, 5".
- Presses to 98%. Opening it grows the card into the header of the line's screen.

**What earns the spot:** lines are ranked by the soonest vehicle you can still walk to, plus the walk again, so a close stop beats a far one. A ride to a station you could walk to almost as quickly (within 2 minutes more) goes last. With out-of-date times, no card stands alone.

### Signature Component: the line screen

From top to bottom ([`3-line.png`](docs/design/3-line.png)):

1. **Line header:** gradient card with a 64 by 52 white route number, "East to Distillery" and the stop as a link.
2. **Leave card:** the verdict at 32 ("Leave now" in green), walk time opposite, then the **journey bar**: a grey stretch for the minutes you can still wait, then a blue dotted walk from a ring (now or leaving) to an ink dot (at the stop), with clock times under it.
3. **Times row:** one horizontally swipeable row of tiles, about 3.3 to a view so the next peeks in, snapping. Up to six times. The one to catch is ink; ones you cannot reach fade to 55% and read "too close".
4. **Next stops:** "on the 3:27", a vertical rail in the route colour with ringed dots, "You board here" first, "End of the line" last, a clock time on the right.

### Signature Component: trip steps

Three columns: time, a 16px rail, text. Walking steps have a dotted grey rail. Rides have a 6px solid rail in the route colour between two ring nodes, with the boarding stop at 16/700, badge and "Toward …", then "Ride 5 stops, 12 min" which unfolds into a grey inset list of stops and times (closed until tapped; it stays as the rider left it), and "Get off at …". Non-TTC rides say "…, not the TTC". The list ends with an ink square and the destination.

## Do's and Don'ts

### Do:

- Keep the map visible and meaningful on every screen.
- Lead with the decision: leave now, leave in N, or too close.
- Write durations over an hour as hours and minutes ("1 h 5 min").
- Show stops, and times at stops, wherever there is real data for them.
- Group related rows into one card and say shared facts once.
- Use route colour only where it identifies a line.
- Keep curves generous and consistent with the corner ladder.
- Animate what changed, and honour reduced motion.
- Say plainly when data is old, missing or only scheduled.
- Check changes at phone size, ideally in the iOS Simulator, and look at the result.

### Don't:

- Don't add dark mode.
- Don't decorate: no extra gradients, large faded shapes, coloured glows, lavender palettes or capsule corners on cards. This was rejected as "AI slop".
- Don't strip it back to flat rows without cards or the route gradient. That was rejected too.
- Don't tighten corners towards 16/12/6. That read as "too boxy".
- Don't fill empty space just because it is empty.
- Don't wrap departure times into a grid.
- Don't use Google Maps or any paid or keyed service.
- Don't show a live-looking number for data that is not live.
- Don't add a brand accent colour that competes with route colours.

## Product context

- **What:** live TTC departures around you, timed to your walk, plus trip planning. A static web app with no server, accounts or API keys.
- **Who:** people riding transit in Toronto, mostly on a phone.
- **The owner's standing requests:** feel like a real maps app; modern, premium, elegant and clean; always show the map; clear division of space and sections; beautiful motion when things open, close or change; swipeable departure times; trip time in hours and minutes; stops wherever useful; accurate results tested live; free data only; no dark mode.
- **Data:** TTC public Umo feed (arrivals, vehicles, routes), City of Toronto open data (stops), OpenFreeMap tiles, Photon (address search and as-you-type suggestions), Transitous (walking times and trip planning). See [`README.md`](README.md) for terms.

## Screens and flows

Screens are addressed by the URL hash.

| Hash | Screen | Sheet | Map shows | Screenshot |
| --- | --- | --- | --- | --- |
| `#welcome` | Brand, hero, two buttons, a note | auto | downtown or last place | `1-welcome` |
| `#locating` | Search bar, "Finding stops near you", skeleton | half | pulsing position | |
| `#place` | Search a place; three example corners | half | current area | `11-search` |
| `#off`, `#lost` | The same search screen under "Location is off" or "Couldn’t find you" | half | current area | |
| `#outside` | "You’re outside Toronto" | auto | current area | |
| `#near` | Home: search bar, lead card, stop cards, "show all", stations, licence note | half | you, nearby stops and stations, walk and route of the lead, its vehicle | `2-nearby`, `5-nearby-tall`, `6-nearby-end`, `7-stops` |
| `#stop/<id>` | Stop name and facts, its lines in one card, stops beside it | half | walk to the stop, first line’s route and vehicle | `4-stop` |
| `#ride/<stop>/<line>` | Line header, leave card, times row, next stops | half or auto | walk, route, the vehicle you would catch | `3-line` |
| `#plan` | Floating From/To card; Home and Work shortcuts; recent or suggested places | half | start and destination | `8-plan` |
| `#options` | Time pill (opens the time sheet), then trip options | half | the chosen trip | `9-options` |
| `#steps` | Duration, timeline, facts, warning, steps | half | trip with boarding places labelled | `10-steps` |

Flow: welcome → (location or search) → near → stop or line. From near, "Where to?" → plan → options → steps.

Going deeper slides in from the right, going back from the left. Depth order: near, then stop and plan, then ride and options, then steps.

## Behaviour that shapes the design

- Stops within 700 m. A line appears once per route, direction and destination, at the closest stop that has it coming.
- More than 14 lines: the first 12 show, then "Show all N lines".
- Arrivals refresh every 30 seconds; countdowns redraw every 10.
- A count of zero reads **Due**.
- A vehicle with a terminal break ahead is "may slip". On a line's screen, if every listed time has one, it is said once.
- A vehicle silent for over 90 seconds is greyed, dashed and labelled with its age.
- Remembered on the device only: last place, five recent destinations, Home and Work.

## Map

OpenFreeMap's "liberty" style, restyled to sit quietly behind the sheet.

| Layer | Colour |
| --- | --- |
| Land | `#f1f1ed` |
| Water | `#a6d1f4` |
| Parks and green | `#c6e8c0` |
| Buildings | `#e3e1db` |
| Roads / edges | `#ffffff` / `#d3d5d2` |
| Highways / edges | `#ffdf8a` / `#e6bd56` |
| Rail | `#bfc2c7` at 70% |
| Labels / halo | `#565c66` / `#ffffff` |

Removed: relief, boundaries, place-name labels, road shields, airports, one-way arrows, paths, tunnels, 3D buildings and most points of interest (parks, museums, attractions, theatres, libraries and town halls remain). Rotation is off.

**Lines:** route 5px in route colour over a 9px white casing; walk 5px dotted blue.

**Markers:**

| Marker | Look |
| --- | --- |
| You | 18px blue dot, white ring, soft halo; a 1.8s pulse while locating |
| Stop | 16px white dot with a red ring; tappable, with a larger invisible hit area |
| Walking-to stop | 32px ink circle with a vehicle-stop icon, white ring |
| Walk time | blue capsule, "1 min walk", just below you |
| Vehicle | route-coloured capsule with icon and number, and a white inner capsule with minutes |
| Stale vehicle | grey, dashed ring, "N min ago" |
| Station | white capsule with a yellow line disc and the station name |
| Boarding node | 14px white dot with ink ring |
| Boarding label | white capsule, 12/700; reads inward from its node, neighbours lifted and dropped apart |
| Destination | 20px ink rounded square, white ring |

Invisible boxes under the markers push street names out of their way.

**Camera:** moves only when the screen, sheet state or map width changes, over 600ms (instantly after a width change). It fits the points that matter inside the area the sheet and floating controls leave free. Typical zoom: 14.5 idle, 15.7 Nearby, 16 a stop, never closer than 16.3 when fitting. A stop more than 2 km away is centred on its own.

## Motion

One easing everywhere: `cubic-bezier(.22, 1, .36, 1)`, a quick start with a long soft landing.

| Moment | What happens | Duration |
| --- | --- | --- |
| First load | the sheet rises from the bottom | 380ms |
| New screen | contents fade in, from 28px to the side (deeper or back) or 10px below | 320ms |
| Opening a departure | the line header grows from the tapped row’s place and height; the rest follows 110ms later | 460ms |
| Data arrives or rows change | new rows rise 10px; reordered rows slide to place | 320ms, 380ms |
| A minute changes | the number rises in from 40% below | 320ms |
| Sheet changes height | it glides, carrying the credit and, up to the half-height position, the locate button | 380ms |
| Press | controls scale to .97 (lead card .98); list rows dim to .55; departure rows fill grey | 80ms in, 250ms out |
| Grip press | the bar widens | 200ms |
| Stop list unfolds | height animates where the browser can; the chevron turns | 300ms |
| Loading | skeleton pulses; position pulses while locating | 1.2s, 1.8s |

**Reduced motion:** CSS animations and transitions are off. New screens only fade; nothing slides, grows or glides.

**Principle:** motion explains where something came from or what changed. Nothing animates on its own except loading.

## Voice and copy

Short, plain, sentence case, from the rider’s side. Curly apostrophes.

- **Statuses:** "Leave now", "Leave in 3 min", "Too close to catch", "Due", "too close", "may slip".
- **Directions and places:** "East to Distillery", "King at Yonge", "East side", "King & Yonge" for a searched corner.
- **Times:** 12-hour without am or pm ("3:27"); ranges with a spaced en dash ("3:38 – 4:17").
- **Durations:** "39 min", "2 h", "1 h 5 min".
- **Failure says what happened and what to do:** "Can’t reach the TTC" with "Retry"; "Couldn’t reach the trip planner." with "Try again"; "No match in Toronto for “…”. Try an intersection, like King and Yonge."
- **Emptiness offers a way on:** "No stops close by" with "Search a place"; when no trip is found, the closest stop to each end is shown.
- **Honesty:** "Scheduled times. Closures and detours aren’t included." / "Closures and detours may be missing." / "Not affiliated with the TTC."

## States

| State | Treatment |
| --- | --- |
| Loading arrivals or trips | skeleton cards, with a spoken status |
| TTC feed unreachable | banner; clock times instead of countdowns; no lead card; the search bar stays |
| Nothing predicted | one muted sentence |
| Map fails to load | the sheet still works |
| Stop list fails to load | "Couldn’t load the stop list" with "Try again" |

## Accessibility

In place: keyboard focus ring; every screen has a heading (visually hidden on Nearby, planning and options) that receives focus after navigation; focus and swipe position survive redraws; icon-only controls are labelled; status messages are announced; the current time tile is marked; reduced motion is honoured.

Not verified: colour contrast has not been measured, and no screen-reader pass has been done. Some controls are under 44px in one dimension (search-bar shortcuts, swap, the plan-card back button, the stop link in the line header, stop-list summaries).

## Decision history

| Version | Owner’s reaction |
| --- | --- |
| Decorated: many gradients, large faded shapes, pill corners, coloured glows, lavender | rejected: "AI slop" |
| Stripped: flat rows, no cards or gradient | rejected: wanted the cards and gradient made elegant, not removed |
| Cards with 16/12/6 corners | rejected: "too boxy"; asked for curves, better spacing and better data layout in cards |
| **Current:** white cards on a grey sheet, one route gradient, corners 28/24/18/10 | **awaiting approval** |

When a look is rejected, refine it with discipline; do not swing to the opposite.

## Known gaps and rough edges

- Not tried on a physical phone or with a real location prompt; Safari’s own bars were only seen in the Simulator.
- No closures or detours, and no live subway times.
- The walk drawn on the Nearby, stop and line screens is a straight line.
- Boarding labels on a trip map can crowd each other or the destination marker.
- The station marker's line disc is always yellow, whatever the line.
- With the sheet tall, a station marker can end up behind the place chip or map credit.
- Token tidy-ups: two near-identical blues and two near-identical inks; an unused pale green variable (`--gosoft`); many radius and spacing values are written as literals rather than variables; the times row asks for a mid-size numeral that has no style of its own.
- Before publishing, Transitous needs the project to be open source with a way to make contact.

## Where it lives

| Thing | File | Look for |
| --- | --- | --- |
| Colour, radius, shadow and easing variables | `style.css` | `:root` |
| Sheet and floating chrome | `style.css`, `app.js` | `#sheet`, `.float`, `render`, `snapSheet`, `wireGrip` |
| Departure rows, lead card, stop card | `style.css`, `app.js` | `.card`, `.card.lead`, `departureCard`, `stopCard`, `near` |
| Line screen | `app.js` | `rideScreen`, `journey`, `callList` |
| Planning and trips | `app.js` | `planScreen`, `options`, `steps`, `timeline` |
| Icons | `app.js` | `ICONS` |
| Map restyle and markers | `map.js`, `style.css` | `LIGHT`, `restyle`, `element`, the `.m-` rules |
| Map scenes | `app.js` | `nearbyScene`, `stopScene`, `tripScene` |
| Motion | `motion.js`, `style.css` | `play`, `glideSheet`, the press rules |
| Formatting and rules | `lib.js` | `duration`, `clock`, `stopLabel`, `routeColours`, `leaveBy`, `slideWay`, `tagOffsets` |

## Running and checking it

```bash
npm start
```

```bash
npm test
```

Open http://localhost:8000. To skip the location prompt, run this in the browser console, then open `#near`:

```js
localStorage.setItem("mm-place", JSON.stringify({ lat: 43.649, lon: -79.3776, label: "King & Yonge" }))
```

Check each changed screen at about 375 by 812, with the sheet half and tall, and at 800px or wider.

## Screenshots

Captured 2026-12-05 from the merged `main`, in headless Chrome at 375 by 812 (the wide one at 1280 by 800). Data is live, so numbers differ each run. Headless Chrome shows no safe areas or browser bars.

| | | |
| --- | --- | --- |
| ![Welcome](docs/design/1-welcome.png) | ![Nearby](docs/design/2-nearby.png) | ![A line](docs/design/3-line.png) |
| ![A stop](docs/design/4-stop.png) | ![Nearby, sheet tall](docs/design/5-nearby-tall.png) | ![Nearby, end of list](docs/design/6-nearby-end.png) |
| ![All stops](docs/design/7-stops.png) | ![Planning](docs/design/8-plan.png) | ![Trip options](docs/design/9-options.png) |
| ![Trip steps](docs/design/10-steps.png) | ![Search](docs/design/11-search.png) | ![Time sheet](docs/design/13-when.png) |

![Wide screen](docs/design/12-wide.png)
