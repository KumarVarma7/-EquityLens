import { NextRequest, NextResponse } from 'next/server'
import { getOrLoad, getCacheSeconds } from '@/services/marketData/cache'

type IndexDefinition = {
  id: 'NIFTY50' | 'SENSEX' | 'BANKNIFTY' | 'INDIAVIX'
  name: string
  providerSymbol: string
  yahooSuffix: string
}

const indices: IndexDefinition[] = [
  { id: 'NIFTY50', name: 'Nifty 50', providerSymbol: '^NSEI', yahooSuffix: 'NSEI' },
  { id: 'SENSEX', name: 'Sensex', providerSymbol: '^BSESN', yahooSuffix: 'BSESN' },
  { id: 'BANKNIFTY', name: 'Nifty Bank', providerSymbol: '^NSEBANK', yahooSuffix: 'NSEBANK' },
  { id: 'INDIAVIX', name: 'India VIX', providerSymbol: '^INDIAVIX', yahooSuffix: 'INDIAVIX' },
]

type YahooChart = {
  chart?: {
    result?: Array<{
      meta?: Record<string, unknown>
      timestamp?: number[]
      indicators?: {
        quote?: Array<{
          open?: Array<number | null>
          high?: Array<number | null>
          low?: Array<number | null>
          close?: Array<number | null>
          volume?: Array<number | null>
        }>
      }
    }>
  }
}

function numberValue(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

async function fetchIndex(index: IndexDefinition, range: string) {
  const rangeMap: Record<string, { range: string; interval: string }> = {
    '1D': { range: '1d', interval: '5m' },
    '5D': { range: '5d', interval: '15m' },
    '1M': { range: '1mo', interval: '1d' },
    '3M': { range: '3mo', interval: '1d' },
    '6M': { range: '6mo', interval: '1d' },
    '1Y': { range: '1y', interval: '1d' },
  }
  const selected = rangeMap[range] ?? rangeMap['1M']
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10_000)
  try {
    const response = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(index.providerSymbol)}?range=${selected.range}&interval=${selected.interval}`,
      { headers: { 'User-Agent': 'EquityLens/3.0 (market intelligence)' }, cache: 'no-store', signal: controller.signal }
    )
    if (!response.ok) return null
    const payload = await response.json() as YahooChart
    const result = payload.chart?.result?.[0]
    if (!result) return null
    const meta = result.meta ?? {}
    const timestamps = result.timestamp ?? []
    const quote = result.indicators?.quote?.[0]
    const history = timestamps.flatMap((timestamp, i) => {
      const open = numberValue(quote?.open?.[i])
      const high = numberValue(quote?.high?.[i])
      const low = numberValue(quote?.low?.[i])
      const close = numberValue(quote?.close?.[i])
      if (open === null || high === null || low === null || close === null) return []
      return [{ date: new Date(timestamp * 1000).toISOString(), open, high, low, close, volume: numberValue(quote?.volume?.[i]) }]
    })
    const price = numberValue(meta.regularMarketPrice)
    const previousClose = numberValue(meta.chartPreviousClose) ?? numberValue(meta.previousClose)
    const change = price !== null && previousClose !== null ? price - previousClose : null
    const changePercent = change !== null && previousClose ? (change / previousClose) * 100 : null
    const marketTime = numberValue(meta.regularMarketTime)
    return {
      id: index.id,
      name: index.name,
      providerSymbol: index.providerSymbol,
      provider: 'Yahoo Finance-compatible chart API',
      price,
      change,
      changePercent,
      previousClose,
      open: numberValue(meta.regularMarketOpen),
      dayHigh: numberValue(meta.regularMarketDayHigh),
      dayLow: numberValue(meta.regularMarketDayLow),
      marketState: typeof meta.marketState === 'string' ? meta.marketState : null,
      asOf: marketTime ? new Date(marketTime * 1000).toISOString() : null,
      history,
    }
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

export async function GET(request: NextRequest) {
  const range = (request.nextUrl.searchParams.get('range') ?? '1M').toUpperCase()
  const key = `market:indices:${range}`
  const payload = await getOrLoad(key, getCacheSeconds('history', 300), 60, async () => {
    const results = await Promise.all(indices.map((index) => fetchIndex(index, range)))
    return {
      indices: results,
      range,
      retrievedAt: new Date().toISOString(),
      source: 'Yahoo Finance-compatible index chart API',
      sourceUrl: 'https://finance.yahoo.com/',
    }
  })
  return NextResponse.json(payload, {
    headers: { 'Cache-Control': 'private, max-age=60, stale-while-revalidate=180' },
  })
}
