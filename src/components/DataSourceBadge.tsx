'use client'

import type { StockQuote } from '@/services/marketData/types'

export function formatDataTimestamp(asOf: string | null, status: StockQuote['status']): string {
  if (!asOf) return 'Update time unavailable'
  if (status === 'EOD' || !asOf.includes('T')) {
    const date = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', dateStyle: 'medium' }).format(new Date(asOf))
    return status === 'EOD' ? `${date} (EOD)` : date
  }
  return `${new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(asOf))} IST`
}

export function DataSourceBadge({ quote }: { quote: StockQuote }) {
  const updated = formatDataTimestamp(quote.asOf, quote.status)
  return (
    <span className={`data-source-badge source-${quote.status.toLowerCase()}`} title={`Source: ${quote.source}\nExchange: ${quote.exchange}\nStatus: ${quote.status}\nLast updated: ${updated}\nCurrency: ${quote.currency}`}>
      {quote.status === 'DELAYED' ? 'DELAYED DATA' : quote.status === 'LIVE' ? 'LIVE DATA' : quote.status === 'EOD' ? 'EOD DATA' : quote.status === 'DEMO' ? 'DEMO DATA' : 'REAL DATA UNAVAILABLE'}
    </span>
  )
}
