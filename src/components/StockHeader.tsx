import { StarIcon } from '@heroicons/react/24/outline'
import type { StockQuote } from '@/services/marketData/types'

export function StockHeader({ quote }: { quote: StockQuote }) {
  const positive = (quote.change ?? 0) >= 0
  const price = quote.price === null ? '—' : `₹${quote.price.toFixed(2)}`
  const change = quote.change === null ? '—' : `₹${Math.abs(quote.change).toFixed(2)}`
  const percent = quote.changePercent === null ? '—' : `${quote.changePercent >= 0 ? '+' : ''}${quote.changePercent.toFixed(2)}%`
  return (
    <section className="stock-header-terminal">
      <div className="stock-title-block">
        <div className="ticker-line"><strong>{quote.symbol}</strong><span>{quote.exchange}</span><span className={positive ? 'status-positive' : 'status-negative'}>{quote.changePercent === null ? 'N/A' : `${positive ? '↑' : '↓'} ${Math.abs(quote.changePercent).toFixed(2)}%`}</span></div>
        <h1>{quote.companyName}</h1>
        <span className="market-status-line">{quote.exchange} · {quote.marketStatus}</span>
      </div>
      <div className="stock-price-block">
        <div className="stock-price">{price}</div>
        <div className={positive ? 'up stock-change' : 'down stock-change'}>
          {quote.change === null ? 'N/A' : `${positive ? '+' : '−'}${change}`} <span>{percent}</span>
        </div>
      </div>
      <button className="watchlist-button" type="button" aria-label={`Add ${quote.symbol} to watchlist`}><StarIcon /> Watchlist</button>
    </section>
  )
}
