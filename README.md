# EquityLens

EquityLens is a Next.js stock and ETF analytics workspace with Supabase authentication, portfolio and watchlist tools, server-side market-provider fallback, and financial dashboards.

## Technology

- Next.js App Router and React
- TypeScript
- Recharts and SVG chart components
- Supabase Auth and PostgreSQL
- EODHD and Yahoo-compatible market providers

## Local setup

1. Install Node.js 22 LTS.
2. Run `npm ci`.
3. Copy `.env.example` to `.env.local`.
4. Configure Supabase and optional market-provider variables.
5. Run `npm run dev`.
6. Open `http://localhost:3000`.

## Environment variables

- `MARKET_DATA_EODHD_API_TOKEN`: optional EODHD API token.
- `MARKET_DATA_QUOTE_CACHE_SECONDS`: quote cache duration.
- `MARKET_DATA_HISTORY_CACHE_SECONDS`: history cache duration.
- `MARKET_DATA_SEARCH_CACHE_SECONDS`: search cache duration.
- `MARKET_NEWS_RSS_URLS`: optional comma-separated permitted RSS feed URLs.
- `SUPABASE_URL`: Supabase project URL.
- `SUPABASE_ANON_KEY`: Supabase public anon key. Never use or expose a service-role key.

## Supabase setup

1. Create a Supabase project.
2. Enable email/password authentication.
3. Configure site and redirect URLs for development and production origins.
4. Run `supabase/schema.sql` in the SQL editor.
5. Confirm that all tables have Row Level Security policies enabled.

The schema includes profiles, portfolios, holdings, transactions, watchlists, workspace state, dashboard layouts, saved screeners, and price alerts.

## Market data

Market requests are made server-side with provider fallback, caching, and timeout/cooldown handling where implemented. EODHD requires a configured token and may provide delayed or end-of-day data. Yahoo-compatible coverage varies by symbol and network availability. Demo data is explicitly labeled and never presented as a verified quote.

## Verification
```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm run start
npm run dev
```

Browser testing should cover login, registration, password reset, stock search, themes, portfolio actions, watchlist persistence, and unavailable-provider states.

## Deployment

Create a Vercel project from this directory. Configure the environment variables in Vercel, set the Supabase redirect URLs, and run `npm ci && npm run build`. No deployment or paid integration has been performed.

## Known limitations

- Provider coverage and freshness depend on external services.
- Cloud portfolio synchronization is schema-ready; browser storage may remain in use until migration UI is completed.
- Price alerts have no push delivery service configured.
- AI and generative research are not enabled.
- Paper trading is intentionally removed.
- Live financial news requires `MARKET_NEWS_RSS_URLS` to contain permitted RSS URLs.
- Announcements, projects, earnings and corporate events require verified providers.
- Provider licensing and public redistribution restrictions remain subject to final review.
