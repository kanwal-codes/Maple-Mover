# 🍁 MapleMover

**Real-time TTC transit tracker with GPS location detection**

MapleMover is a Python/Streamlit app that locates you in Toronto and surfaces the nearest TTC stops with live arrivals. It includes robust geocoding, bounds validation, caching, and resilient fallbacks for live data.

## 🚀 Quick Start

```bash
# Clone
git clone https://github.com/kanwal-codes/MapleMover.git
cd MapleMover

# Python 3.9+ recommended
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run Streamlit app
python -m streamlit run src/app.py
# Alternate entry points are also available:
#   python -m streamlit run streamlit_app.py
#   python -m streamlit run app.py

# Open: http://localhost:8501
```

## ✨ Features

- **🌍 GPS detection**: Browser geolocation with graceful fallbacks
- **📍 Address search**: Nominatim geocoding and reverse geocoding
- **🗺️ Toronto-only guardrails**: Bounds validation to reduce bad requests
- **🚌 Live TTC data**: Real-time fetch with fallback data when needed
- **🧭 Nearest stops**: Distance-based sorting for relevance
- **🗂️ Caching**: Route/stop cache to speed up lookups
- **🐳 Docker**: Containerized run for prod
- **🧪 Tests**: Pytest setup for critical services

## 🔎 How it works (end-to-end)

1) Input: You either allow browser GPS or type an address.
2) Geocoding: We use Nominatim to translate address ↔ coordinates.
3) Bounds check: If outside Toronto, we short-circuit with a friendly message instead of calling TTC APIs.
4) Data fetch: We query TTC data (with timeouts and rate limits). If unavailable, we fall back to cached/static data.
5) Processing: We compute distances, sort by nearest, and limit results for clarity.
6) Display: Results and arrival times render in Streamlit with clean, mobile-friendly UI.

## 🧱 Architecture (high-level)

```
Browser (GPS/Address)
    ↓
Streamlit UI (src/ui/*)
    ↓            ↑
Services (geocoding/location) ──→ Styles (src/styles/*)
    ↓
API layer (src/api/*: ttc_client, dynamic_transit)
    ↓
Cache/Utils (src/utils/*: routes_cache, geo_utils)
    ↓
Data shown (nearest stops, arrivals)
```

## 🏗️ Project Structure

```
MapleMover/
├── app.py                      # Alt entry (Streamlit)
├── streamlit_app.py            # Alt entry (Streamlit)
├── src/
│   ├── app.py                  # Primary Streamlit app (recommended)
│   ├── api/
│   │   ├── dynamic_transit.py  # Dynamic data orchestration
│   │   ├── ttc_client.py       # TTC API client and fallbacks
│   │   └── ttc_data_sources.py # Data source utilities
│   ├── config/
│   │   └── settings.py         # App settings and constants
│   ├── geocoding/
│   │   └── service.py          # Geocoding and reverse geocoding
│   ├── services/
│   │   └── location.py         # Location helpers
│   ├── styles/                 # CSS for Streamlit UI
│   ├── ui/
│   │   ├── components.py       # UI sections and render helpers
│   │   ├── forms.py            # Search + GPS controls
│   │   ├── layouts.py          # Layout helpers
│   │   └── transit.py          # Transit results and cards
│   ├── utils/
│   │   ├── cache.py            # Cache helpers
│   │   ├── geo_utils.py        # Geo math and helpers
│   │   └── routes_cache.py     # Route cache access
│   └── tests/
│       └── test_api_client.py  # Sample tests
├── cache/
│   ├── routes_cache.json       # Generated cache (optional)
│   └── routes_cache.pkl        # Generated cache (optional)
├── create_routes_cache.py      # Build route cache locally
├── requirements.txt
├── requirements_production.txt
├── run_app.sh                  # Prod launcher
├── dev.sh                      # Dev convenience script
├── Dockerfile
├── maple_mover.env             # Optional env file
└── README.md
```

## 🔧 Configuration

- **Environment file**: `maple_mover.env` (optional) – export or load with your preferred method.

Example variables:
```bash
# API behavior
REQUEST_TIMEOUT=30
API_RATE_LIMIT=0.2

# Results tuning
MAX_STATIONS=10
MAX_ARRIVALS=3

# Debugging
DEBUG=true
```

Note: Core app does not require Google Maps; a key can optionally be set for geocoding.

## 📦 Modules overview

- `src/app.py`: Main Streamlit app entry; orchestrates UI, location, geocoding, TTC data.
- `src/api/ttc_client.py`: Unified TTC client, rate limiting, caching, legacy-compat extraction.
- `src/api/dynamic_transit.py`: NextBus discovery service, vehicle locations, nearest stops.
- `src/api/ttc_data_sources.py`: UnifiedTTCService types and data-source wiring.
- `src/geocoding/service.py`: Address↔coords via Nominatim, optional Google fallback, Toronto bounds.
- `src/services/location.py`: Browser geolocation handling and session state plumbing.
- `src/ui/*`: Components, forms, layout, transit cards, maps, footer.
- `src/styles/*`: Streamlit-scoped CSS for consistent theming.
- `src/utils/cache.py`: Simple in-memory cache with TTL.
- `src/utils/geo_utils.py`: Distance math and helpers.
- `src/utils/routes_cache.py`: Disk cache for discovered routes/stops.
- `src/tests/test_api_client.py`: Example test for API client behavior.

## 📄 Entry Points & Homepage Files

The app has multiple entry points depending on deployment:

- **`src/app.py`** (Primary, recommended)
  - Main Streamlit app with full functionality
  - Single-page design: search → results
  - Uses modular UI components from `src/ui/`

- **`streamlit_app.py`** (Streamlit Cloud entry)
  - Required by Streamlit Cloud deployment
  - Imports and runs `src/app.py` as the main app
  - Handles environment setup and path configuration

- **`app.py`** (Root-level redirect)
  - Simple redirect to `pages/1_Homepage.py`
  - Legacy multi-page navigation entry point

- **`pages/1_Homepage.py`** (Multi-page mode)
  - Homepage for Streamlit's multi-page app structure
  - Loads `HOMEPAGE_REFERENCE_HTML.html` (if exists) via `components.html`
  - Adds JavaScript for auto location detection and navigation to Transit page
  - Routes to `pages/2_Transit.py` on search/interaction

- **`homepage_streamlit.py`** (Standalone reference)
  - Legacy standalone demo/reference file
  - Similar to `pages/1_Homepage.py` but not part of multi-page structure
  - May reference deleted `HOMEPAGE_REFERENCE_HTML.html`

**Recommendation:** Use `src/app.py` directly (or via `streamlit_app.py` for Cloud). The `pages/` structure and `homepage_streamlit.py` appear to be legacy/reference implementations.

## 📁 File-by-file (what each does, how it works)

- Root
  - `app.py`, `streamlit_app.py`: Alternative Streamlit entry points; prefer `src/app.py`.
  - `create_routes_cache.py`: Runs route/stop discovery and writes `cache/routes_cache.*` for faster startups.
  - `Dockerfile`: Container build for Streamlit app.
  - `requirements.txt`, `requirements_production.txt`: Dependencies (dev/prod).
  - `run_app.sh`, `dev.sh`: Convenience scripts to launch locally/prod.
  - `maple_mover.env`: Example env vars (timeouts, rate limits, etc.).
  - `cache/`: Generated cache files used by `src/utils/routes_cache.py`.

- `src/config/settings.py`
  - Central config: API rate limiting, request timeouts, result limits, page config, and optional Google Maps key.
  - Loaded via `dotenv`; safe defaults provided.

- `src/api/ttc_client.py`
  - High-level TTC client composing multiple data sources through `UnifiedTTCService`.
  - Adds simple caching (seconds), rate limiting, and converts data to a UI-friendly legacy structure.

- `src/api/dynamic_transit.py`
  - NextBus-powered discovery of routes and stops, plus fetching predictions and vehicle locations.
  - Finds nearest stops by distance, limits to closest N, and enriches with vehicle info.

- `src/api/ttc_data_sources.py`
  - Types and the unified service used by `ttc_client.py` to abstract over sources.

- `src/geocoding/service.py`
  - Address→coords (tries Google if key present, else Nominatim) and coords→address with caching.
  - Toronto-bounds check short-circuits calls and informs the UI.

- `src/services/location.py`
  - Reads browser-provided coordinates from Streamlit query params and session state.

- `src/ui/layouts.py`
  - Sets page config, loads CSS, renders sticky header and layout tweaks.

- `src/ui/forms.py`
  - Renders the search bar, handles Enter-to-search, and Detect Location button wiring.

- `src/ui/transit.py`
  - Renders transit results list/cards and the map; landing page featured routes; small utilities.

- `src/ui/components.py`
  - Orchestrates UI sections, shared message helpers, and performance panel (cache info, data sources).

- `src/styles/*.css`
  - App-wide styles loaded early for consistent theming and spacing.

- `src/utils/cache.py`
  - Simple in-memory TTL cache with helpers (get/set/clear/cleanup), used across services.

- `src/utils/geo_utils.py`
  - Distance calculations and geo helpers used for sorting nearest stops.

- `src/utils/routes_cache.py`
  - Persistent routes/stops cache; prefers Redis if available, falls back to disk JSON/Pickle.

- `src/tests/test_api_client.py`
  - Sample unit tests for API layer behavior.

## ▶️ Running

```bash
# Dev script (auto reload, where supported)
./dev.sh

# Manual
source venv/bin/activate
python -m streamlit run src/app.py
```

### Docker
```bash
docker build -t maple-mover .
docker run --rm -p 8501:8501 \
  --env-file maple_mover.env \
  maple-mover

# Open: http://localhost:8501
```

## 🗂️ Caching (optional but recommended)

Generate local TTC route cache to speed up lookups:
```bash
source venv/bin/activate
python create_routes_cache.py
```
The cache files will appear in `cache/` and are read via `src/utils/routes_cache.py`.

## 🧪 Testing

```bash
source venv/bin/activate
python -m pytest src/tests -v

# Run a specific test file
python -m pytest src/tests/test_api_client.py -v
```

## 🧰 Troubleshooting

- No location prompt appears
  - Ensure your browser allows location for `http://localhost:8501`.
- “Outside Toronto” message but I’m in Toronto
  - Check precise browser location. Try address search to compare.
- API feels slow
  - Increase `REQUEST_TIMEOUT`, or run with a stable network. Fallbacks will keep the UI responsive.
- No results
  - Try a different address or widen search radius in settings if you’ve customized code.

## ❓ FAQ

- Which TTC API do you use?
  - We integrate with MyTTC-style endpoints via `src/api/ttc_client.py`, with timeouts and fallback paths.
- Does it store my location?
  - No. Location is used transiently in your browser session to compute nearby stops.
- Can I deploy this?
  - Yes, use Docker instructions above or deploy Streamlit to your infra.

## 🔍 Technical Highlights

- Robust geo utilities and Toronto-bounds validation
- Dynamic vs. cached data access paths for resilience
- Clear UI composition in `src/ui/` with styles in `src/styles/`
- Production-friendly with Docker and pinned requirements

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch (`git checkout -b feature/awesome`)
3. Commit (`git commit -m "feat: add awesome"`)
4. Push (`git push origin feature/awesome`)
5. Open a PR

## 📄 License

This project is open source. See the `LICENSE` file for details.

---

Made with ❤️ for Toronto commuters. 🍁🚌