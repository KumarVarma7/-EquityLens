import { NextRequest, NextResponse } from 'next/server'
import { normalizeSymbol } from '@/services/marketData/symbol'
import { realMarketDataProvider } from '@/services/marketData/provider'

export async function GET(request: NextRequest) {
  const symbol = normalizeSymbol(request.nextUrl.searchParams.get('symbol') ?? '')
  if (!symbol) return NextResponse.json({ error: 'Symbol is required' }, { status: 400 })
  const quote = await realMarketDataProvider.getQuote(symbol)
  if (!quote) return NextResponse.json({ error: 'Market data unavailable', status: 'UNAVAILABLE' }, { status: 502 })
  return NextResponse.json(quote, { headers: { 'Cache-Control': 'private, max-age=30, stale-while-revalidate=60' } })
}
