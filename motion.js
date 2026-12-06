// Motion that shows what changed: where a new screen came from, what a tapped row became, where the sheet went.
const still = matchMedia("(prefers-reduced-motion: reduce)");
const EASE = "cubic-bezier(.22, 1, .36, 1)";
const ENTER = 460; // ms a new screen takes to settle; a redraw inside that carries on where it was
const SHOWN = { opacity: 1, translate: "0 0" };

let arrival = { at: -ENTER };
let tapped = null; // where the departure row just opened was, so the next header can grow out of it
let gliding = [];

function run(el, frames, elapsed, timing) {
  el.animate(frames, { easing: EASE, fill: "backwards", ...timing }).currentTime = elapsed;
}

/** Where an element sits within the sheet, so the sheet's own travel is never counted as the element's. */
const inSheet = (el) => el.getBoundingClientRect().top - el.closest("#sheet").getBoundingClientRect().top;
/** A row inside a card moves with its card, so it is placed within the card. */
const groupOf = (el) => el.parentElement.closest("[data-group]");
const place = (el) => {
  const group = groupOf(el);
  return { group: group?.dataset.k ?? "", top: group ? el.getBoundingClientRect().top - group.getBoundingClientRect().top : inSheet(el) };
};

/** What is on screen before a redraw, to tell afterwards what is new, what moved and which numbers changed. */
export const snapshot = (view) => ({
  places: new Map([...view.querySelectorAll("[data-k]")].map((el) => [el.dataset.k, place(el)])),
  rolls: new Map([...view.querySelectorAll("[data-roll]")].map((el) => [el.dataset.roll, el.textContent])),
  loading: Boolean(view.querySelector(".skeleton")),
});

/** `fresh` is a new screen; `way` is 1 going deeper, -1 going back, 0 otherwise. */
export function play(view, before, fresh, way) {
  const loaded = before.loading && !view.querySelector(".skeleton");
  if (fresh || loaded) arrival = { at: performance.now(), way: fresh ? way : 0, row: fresh ? tapped : null };
  if (fresh) tapped = null;
  const elapsed = performance.now() - arrival.at;
  if (elapsed < ENTER) enter(view, elapsed);
  else if (!still.matches) settle(view, before);
}

/** The screen arrives as one piece. Opened from a row, its header grows out of that row instead. */
function enter(view, elapsed) {
  const { way, row } = arrival;
  const hero = row && !still.matches && view.querySelector(".ridehero");
  const from = { opacity: 0, translate: still.matches || hero ? "0 0" : way ? `${way * 28}px 0` : "0 10px" };
  for (const el of view.children) {
    if (el !== hero) run(el, [from, SHOWN], elapsed, { duration: 320, delay: hero ? 110 : 0 });
  }
  if (!hero) return;
  // It starts at the row's height, taller for most rows, and what's below rides up as it closes.
  const to = { top: inSheet(hero), height: hero.offsetHeight };
  run(hero, [
    { translate: `0 ${row.top - to.top}px`, height: `${row.height}px` },
    { translate: "0 0", height: `${to.height}px` },
  ], elapsed, { duration: ENTER });
}

/** The same screen redrawn: new rows fade in, re-ordered ones slide to place, changed minutes tick over. */
function settle(view, before) {
  for (const el of view.querySelectorAll("[data-k]")) {
    const row = el.closest("li") ?? el;
    const was = before.places.get(el.dataset.k);
    const now = place(el);
    if (!was || was.group !== now.group) {
      const card = groupOf(el);
      if (card && !before.places.has(card.dataset.k)) continue; // its whole card is arriving
      run(row, [{ opacity: 0, translate: "0 10px" }, SHOWN], 0, { duration: 320 });
    } else {
      const moved = was.top - now.top;
      if (Math.abs(moved) > 2 && Math.abs(moved) < innerHeight) run(row, [{ translate: `0 ${moved}px` }, { translate: "0 0" }], 0, { duration: 380 });
    }
  }
  for (const el of view.querySelectorAll("[data-roll]")) {
    const was = before.rolls.get(el.dataset.roll);
    if (was !== undefined && was !== el.textContent) run(el, [{ opacity: 0, translate: "0 40%" }, SHOWN], 0, { duration: 320 });
  }
}

/** Where the sheet is right now, even mid-glide. Stops the glide so the new layout can be measured. */
export function holdSheet(sheet) {
  const top = sheet.getBoundingClientRect().top;
  for (const animation of gliding) animation.cancel();
  gliding = [];
  return top;
}

/**
 * The sheet glides from where it was to where layout now puts it; the riders go with it.
 * `capped` riders (the locate button) follow the sheet's edge only up to `cap` px of sheet height, then hold still while it slides over them.
 */
export function glideSheet(sheet, from, riders, capped = [], cap = 0) {
  const to = sheet.getBoundingClientRect().top;
  if (still.matches || Math.abs(to - from) < 2) return;
  const timing = { duration: 380, easing: EASE };
  const [h0, h1] = [innerHeight - from, innerHeight - to];
  const at = (p) => Math.min(h0 + (h1 - h0) * p, cap) - Math.min(h1, cap); // how far the sheet's edge is from its resting place, capped
  const hit = (cap - h0) / (h1 - h0); // when the edge crosses the cap
  const marks = hit > 0 && hit < 1 ? [0, hit, 1] : [0, 1];
  gliding = [
    sheet.animate([{ top: `${from}px` }, { top: `${to}px` }], timing),
    ...riders.filter(Boolean).map((el) => el.animate([{ translate: `0 ${from - to}px` }, { translate: "0 0" }], timing)),
    ...capped.filter(Boolean).map((el) => el.animate(marks.map((offset) => ({ offset, translate: `0 ${-at(offset)}px` })), timing)),
  ];
}

export function watchTaps() {
  document.addEventListener("click", (e) => {
    const row = e.target.closest?.("a.card");
    if (row) tapped = { top: inSheet(row), height: row.offsetHeight };
  });
}
