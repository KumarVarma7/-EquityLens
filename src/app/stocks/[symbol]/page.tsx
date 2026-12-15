import { AppShell } from '@/components/AppShell'
import { StockWorkspace } from '@/components/StockWorkspace'
import { realMarketDataProvider } from '@/services/marketData/provider'

export default async function StockPage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params
  const profile = await realMarketDataProvider.getStock(symbol)

  if (!profile) {
    return (
      <AppShell>
        <section className="terminal-panel empty-terminal" style={{ minHeight: 420 }}>
          <span className="eyebrow">REAL DATA UNAVAILABLE</span>
          <strong>Market data is temporarily unavailable.</strong>
          <span>We could not retrieve a verified quote and daily OHLC data for {symbol.toUpperCase()}.</span>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <a className="btn primary" href={`/stocks/${encodeURIComponent(symbol)}`}>Retry</a>
          </div>
        </section>
      </AppShell>
    )
  }

  return <AppShell><StockWorkspace profile={profile} /></AppShell>
}
