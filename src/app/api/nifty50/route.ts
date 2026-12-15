import { NextResponse } from 'next/server'
import { NIFTY50_INSTRUMENTS, NIFTY50_LAST_VERIFIED } from '@/data/nifty50'
import { realMarketDataProvider } from '@/services/marketData/provider'

async function mapLimited<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const output: R[] = new Array(items.length)
  let cursor = 0
  async function worker() {
    while (cursor < items.length) {
      const index = cursor++
      output[index] = await fn(items[index])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return output
}

export const dynamic = 'force-dynamic'

export async function GET() {
  const quotes = await mapLimited(NIFTY50_INSTRUMENTS, 6, async (instrument) => {
    const quote = await realMarketDataProvider.getQuote(instrument.symbol)
    return { instrument, quote }
  })

  return NextResponse.json({
    constituents: quotes,
    lastVerified: NIFTY50_LAST_VERIFIED,
    source: 'NSE Indices constituent CSV',
    sourceUrl: 'https://nsearchives.nseindia.com/content/indices/ind_nifty50list.csv',
  }, { headers: { 'Cache-Control': 'private, max-age=60, stale-while-revalidate=180' } })
}
