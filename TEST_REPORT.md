# Test report

- `npm ci`: passed after resolving a Windows node_modules file lock.
- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm test`: passed, with 2 Nifty 50 directory checks.
- Clean `npm run build`: passed with 29 routes.
- `/dashboard`: HTTP 200.
- `/nifty50`: HTTP 200.
- `/market-news`: HTTP 200.
- `/stocks/RELIANCE`: HTTP 200.
- `/api/market/indices?range=1M`: HTTP 200; Nifty 50, Sensex, Nifty Bank and India VIX provider fields returned.
- `/api/news?pageSize=5`: HTTP 200; returned explicit no-feed limitation and no fabricated articles.
- Live quote coverage remains provider-dependent; unavailable values are not fabricated.
- Browser automation, Playwright screenshots, provider failure fixtures and Supabase RLS tests remain pending.
