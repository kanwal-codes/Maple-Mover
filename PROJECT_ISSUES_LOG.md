# MapleMover – Project Issues Log (Condensed)

One-stop summary of the problems we faced, why they happened, and how we fixed them. Use this file for onboarding, triage, and retrospectives.

## Executive summary
- Search, CSS, and layout issues were caused by style load order and specificity conflicts.
- Data reliability issues were mitigated with timeouts, rate limits, and robust fallbacks.
- Accuracy/perf issues were solved with better geo math, deterministic sorting, and caching.
- UX clarity improved via Toronto-bounds validation and clear copy.

## Issues overview (quick table)

| Issue | Root cause | Fix | Status | Key refs |
|---|---|---|---|---|
| Search bar styling & Enter key | CSS specificity + scattered handlers | Consolidated CSS, normalized classes, fixed Enter handling | Fixed | SEARCH_BAR_*; tests: test_search_* |
| CSS load conflicts | Streamlit vs custom CSS order | Enforced load order, minimal specificity bump | Fixed | CSS_*; src/styles/* |
| Homepage parity (Streamlit/React) | Divergent tokens/spacing | Aligned tokens; verified vs reference/demo | Fixed | HOMEPAGE_*; Homepage/ |
| Horizontal transit cards | Rigid widths; missing clamps | Breakpoints + text clamp; spacing harmonized | Fixed | HORIZONTAL_*; Transit Info Card Design/ |
| Nearest 10 stops accuracy | Rounding + tie-breaker gaps | Improved haversine, deterministic sort, post-filter check | Fixed | FIXED_NEAREST_10.md; geo_utils.py |
| Real-time vs fallback | API variability; tight coupling | Timeouts, rate limit, structured fallbacks, messaging | Improved | REALTIME_*; api/* |
| Sorting & performance | Redundant work; unoptimized sort | Caching; tuned sort/memoization | Improved | OPTIMIZED_SORTING.md; utils/* |
| API guardrails | Long-tail latency/errors | REQUEST_TIMEOUT, API_RATE_LIMIT, better retries | Stable | api/ttc_client.py; env |
| Toronto bounds & copy | Late validation; unclear UX | Early bounds check; friendly message | Fixed | HOW_IT_WORKS.md; services/location.py |
| 121 King directions | Missing mapping | Added explicit mapping + verification | Fixed | BUS_DIRECTIONS_FIX.md; check_121_king.py |
| Location investigations | Edge geography sanity checks | Validated markers/results | Documented | UNION_*, 32_MARBLE_*, SENECA_* |
| Testing flakiness | Async timing; network deps | Targeted waits; isolate network in unit tests | Improved | tests/* |
| Docker/env | Config drift | --env-file, documented port 8501 | Working | Dockerfile; README.md |

## Brief details (two-liners)

- Search bar
  - Cause: Style collisions and mixed Enter handling.
  - Fix: CSS consolidation, consistent classes, keyboard tests.
  - Refs: `SEARCH_BAR_FIX.md`, `SEARCH_BAR_FIX_EXPLAINED.md`, `SEARCH_BAR_FORMATTING_APPLIED.md`, `SEARCH_BAR_CSS_CONSOLIDATION_REPORT.md`, `SEARCH_BAR_STYLING_FILES.md`, `FINAL_SEARCH_BAR_VERIFICATION.md`, tests `test_search_bar_enter.py`, `test_search_box.py`, `test_search_flow.py`.

- CSS loading
  - Cause: Order/specificity across Streamlit and custom styles.
  - Fix: Load order policy; restrained specificity.
  - Refs: `CSS_FIX_SUMMARY.md`, `CSS_LOADING_DIAGNOSTICS.md`, `src/styles/*`.

- Homepage parity
  - Cause: Divergent tokens between stacks.
  - Fix: Token/spacing alignment and verification.
  - Refs: `HOMEPAGE_IMPLEMENTATION_STEPS.md`, `HOMEPAGE_INTEGRATION_COMPLETE.md`, `HOMEPAGE_REFERENCE_HTML.html`, `Homepage/`.

- Horizontal cards
  - Cause: Rigid widths and missing clamps.
  - Fix: Breakpoints, clamp, gap/line-height harmonization.
  - Refs: `HORIZONTAL_FIX.md`, `HORIZONTAL_CARDS_COMPLETE.md`, `Transit Info Card Design/`.

- Nearest 10 stops
  - Cause: Rounding and sort tie handling.
  - Fix: Better haversine + deterministic sort + post-filter.
  - Refs: `FIXED_NEAREST_10.md`, `NEAREST_10_STOPS_FIX.md`, `src/utils/geo_utils.py`.

- Real-time vs fallback
  - Cause: Live API instability.
  - Fix: Timeouts, rate limit, fallback data + messaging.
  - Refs: `REALTIME_VS_HARDCODED.md`, `REALTIME_SUMMARY.md`, `OPTIMIZED_REALTIME.md`, `src/api/{dynamic_transit.py,ttc_client.py,ttc_data_sources.py}`.

- Sorting & performance
  - Cause: Redundant computations and sort overhead.
  - Fix: Caching + tuned sorting + memoization.
  - Refs: `OPTIMIZED_SORTING.md`, `src/utils/{cache.py,routes_cache.py}`.

- API guardrails
  - Cause: Latency/error variance.
  - Fix: `REQUEST_TIMEOUT`, `API_RATE_LIMIT`, better retries.
  - Refs: `src/api/ttc_client.py`, `maple_mover.env`.

- Toronto bounds & copy
  - Cause: Late validation, unclear UX.
  - Fix: Early bounds check; friendly copy (see `src/ui/components.py`: "Coming soon to your area!!").
  - Refs: `HOW_IT_WORKS.md`, `src/services/location.py`, `src/ui/{components.py,transit.py}`.

- 121 King directions
  - Cause: Missing direction mapping.
  - Fix: Explicit mapping; verified via script.
  - Refs: `BUS_DIRECTIONS_FIX.md`, `check_121_king.py`.

- Location investigations
  - Union: Marker/data sanity; Refs: `UNION_STATION_REPORT.md`.
  - Marblemount: Boundaries/results; Refs: `32_MARBLE_MOUNT_REPORT.md`, `32_MARBLEMOUNT_RESULTS.md`.
  - Seneca: Coordinates/results; Refs: `SENECA_COLLEGE_RESULTS.md`, `get_seneca_coords.py`.

- Testing flakiness
  - Cause: Async timing + network coupling.
  - Fix: Targeted waits; isolate network in unit tests.
  - Refs: `src/tests/test_api_client.py`, `test_search_bar_enter.py`, `test_search_box.py`, `test_search_flow.py`.

- Docker/env
  - Cause: Config drift between environments.
  - Fix: `--env-file maple_mover.env`; document port 8501.
  - Refs: `Dockerfile`, `README.md`.

---

If a regression appears: find the row in the table, open the refs, and apply the listed fix pattern.
