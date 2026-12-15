# Lovable UI Handoff

## Integration rule
Lovable may improve presentation only. Keep existing Next.js routes, server components, API routes, Supabase authentication and market providers intact.

## Routes
- `/dashboard`: Market Command Centre
- `/nifty50`: Nifty 50 directory and breadth
- `/stocks/[symbol]`: individual stock workspace
- `/discover`: ETF discovery
- `/screener`: stock screener
- `/compare`: instrument comparison
- `/market-news`: permitted RSS news
- `/announcements`: corporate announcements empty-state/provider integration point
- `/projects`: project and order intelligence
- `/earnings`: earnings intelligence
- `/calendar`: corporate events calendar
- `/portfolio`: portfolio workspace
- `/watchlist`: watchlist workspace
- `/notifications`: notification centre
- `/research`: research
- `/tools`: financial tools
- `/settings`: settings

## Existing component boundaries
- `src/components/AppShell.tsx`: shell, sidebar and top bar
- `src/components/StockWorkspace.tsx`: stock tabs and market display
- `src/components/CandlestickChart.tsx`: stock chart
- `src/components/StockSearch.tsx`: global search
- `src/components/AuthGate.tsx`: Supabase authentication
- `src/components/IntelligencePage.tsx`: provider-required empty-state template

## API contracts
- `GET /api/market/indices?range=1M`: index quote and historical points
- `GET /api/nifty50`: 50 constituents and bounded quote results
- `GET /api/market/quote?symbol=RELIANCE`: quote
- `GET /api/market/history?symbol=RELIANCE&range=1Y`: OHLC history
- `GET /api/market/profile?symbol=RELIANCE`: profile
- `GET /api/market/search?q=RELIANCE`: stock search
- `GET /api/news?symbol=RELIANCE&page=1&pageSize=10`: RSS-derived articles

## Theme variables
Use existing `--aq-*` CSS custom properties and theme classes. Do not replace provider or authentication logic.

## Required interaction protections
- Never render unavailable quotes as zero.
- Never render missing breadth values as zero except for a verified count of zero.
- Never fabricate news, announcements or corporate events.
- Preserve original source links and timestamps.
- Preserve `NIFTY50_LAST_VERIFIED` and NSE source attribution.
- Keep public and personal workspaces separated.
