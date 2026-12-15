# EquityLens — phase implementation status

## Completed and verified
- Renamed the score UI to EquityLens Score and removed the Astra local-storage namespace.
- Fixed invalid stock navigation defaults and removed the demo-stock route button.
- Added price and time axes, hover tooltips and crosshairs to the SVG chart.
- Improved Yahoo-compatible market-state handling and missing opening-price fallback behavior.
- Added a dedicated Nifty 50 sidebar route and 50-constituent instrument directory.
- Added `/api/nifty50` with bounded quote concurrency and `/nifty50` heatmap/table/CSV experience.
- Added search, sector filtering and provider-attributed unavailable states.
- Added lint/test scripts and a focused Nifty 50 directory test.
- Verified `npm run typecheck`, `npm run lint`, `npm test`, and a clean `npm run build`.
- Smoke-tested `/nifty50`, `/stocks/RELIANCE`, and `/api/nifty50` against the production server.

## Remaining for full Phase 2+
- Live Nifty 50 index quote is not yet included; constituents use provider quote APIs.
- Weight and market-cap heatmap sizing are not enabled because no permitted provider currently supplies verified values.
- News, announcements, projects, sentiment, corporate calendar and notifications need provider/database implementation.
- Supabase migration and RLS for the new intelligence entities remain pending.
- Browser automation and live visual screenshots were not completed in this pass.
- Provider licensing and Redis/server scheduling are deployment decisions.
