import { NextRequest, NextResponse } from 'next/server'
import { realMarketDataProvider } from '@/services/marketData/provider'

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q') ?? ''
  const quotes = await realMarketDataProvider.searchStocks(query)
  return NextResponse.json({ results: quotes })
}
