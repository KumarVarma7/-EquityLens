import { NextRequest, NextResponse } from 'next/server'
import { normalizeSymbol } from '@/services/marketData/symbol'
import { realMarketDataProvider } from '@/services/marketData/provider'

export async function GET(request: NextRequest) {
  const symbol = normalizeSymbol(request.nextUrl.searchParams.get('symbol') ?? '')
  const range = request.nextUrl.searchParams.get('range')?.toUpperCase() ?? '1Y'
  if (!symbol) return NextResponse.json({ error: 'Symbol is required' }, { status: 400 })
  const result = await realMarketDataProvider.getHistory(symbol, range)
  if (!result) return NextResponse.json({ error: 'Historical market data unavailable', status: 'UNAVAILABLE' }, { status: 502 })
  return NextResponse.json(result, { headers: { 'Cache-Control': 'private, max-age=300, stale-while-revalidate=900' } })
}
