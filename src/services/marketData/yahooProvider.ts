import { canRequestProvider, coolDownProvider, getCacheSeconds, getCached, setCached } from './cache'
import { calculateTechnicalIndicators } from './technicalIndicators'
import { getSymbolName, normalizeSymbol, searchKnownSymbols, toProviderSymbol } from './symbol'
import type { MarketDataProvider, MarketHistory, OHLCData, StockProfile, StockQuote } from './types'

type YahooChartResponse = {
  chart?: {
    result?: Array<{
      meta?: Record<string, unknown>
      timestamp?: number[]
      indicators?: {
        quote?: Array<{ open?: Array<number | null>; high?: Array<number | null>; low?: Array<number | null>; close?: Array<number | null>; volume?: Array<number | null> }>
      }
    }>
    error?: unknown
  }
}

const fetchTimeout = 10_000
const yahooRequests = new Map<string, Promise<Response>>()

async function fetchJson(url: string): Promise<Response> {
  const pending = yahooRequests.get(url)
  if (pending) return (await pending).clone()
  if (!canRequestProvider('YAHOO')) throw new Error('Yahoo provider is cooling down after a recent limit or network failure.')
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), fetchTimeout)
  const request = fetch(url, {
    headers: { 'User-Agent': 'EquityLens/2.0 (development; student project)' },
    cache: 'no-store',
    signal: controller.signal,
  }).then(async (response) => {
    const body = await response.text()
    if (response.status === 429) coolDownProvider('YAHOO', 15 * 60 * 1000)
    else if (response.status === 401 || response.status === 403) coolDownProvider('YAHOO', 30 * 60 * 1000)
    else if (response.status >= 500) coolDownProvider('YAHOO', 60 * 1000)
    return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers })
  }).catch((error: unknown) => {
    coolDownProvider('YAHOO', 60 * 1000)
    throw error
  })
  yahooRequests.set(url, request)
  try {
    return (await request).clone()
  } finally {
    clearTimeout(timeout)
    if (yahooRequests.get(url) === request) yahooRequests.delete(url)
  }
}

function numberValue(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export class YahooMarketDataProvider implements MarketDataProvider {
  async searchStocks(query: string): Promise<StockQuote[]> {
    const known = searchKnownSymbols(query)
    const normalized = query.trim()
    if (!normalized) return known.map((item) => this.quoteForSearch(item))
    const cacheKey = `search:${normalized.toUpperCase()}`
    const cached = getCached<StockQuote[]>(cacheKey)
    if (cached) return cached

    try {
      const response = await fetchJson(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(normalized)}&quotesCount=8&newsCount=0`)
      if (!response.ok) throw new Error(`Search request failed: ${response.status}`)
      const payload = await response.json() as { quotes?: Array<{ symbol?: string; longname?: string; shortname?: string; exchange?: string; quoteType?: string }> }
      const yahooQuotes = (payload.quotes ?? [])
        .filter((item) => ['EQUITY','ETF'].includes(item.quoteType ?? '') && item.exchange === 'NSI')
        .map((item) => ({
          symbol: (item.symbol ?? '').replace(/\.NS$/i, ''),
          companyName: item.longname ?? item.shortname ?? getSymbolName((item.symbol ?? '').replace(/\.NS$/i, '')) ?? (item.symbol ?? ''),
          exchange: 'NSE' as const,
        }))
      const merged = [...known, ...yahooQuotes].filter((item, index, all) =>
        all.findIndex((candidate) => candidate.symbol.toUpperCase() === item.symbol.toUpperCase()) === index
      ).slice(0, 8)
      return setCached(cacheKey, merged.map((item) => this.quoteForSearch(item)), 300)
    } catch (error) {
      console.warn('[market-data] Yahoo search unavailable:', error instanceof Error ? error.message : 'unknown provider error')
      return setCached(cacheKey, known.map(item=>this.quoteForSearch(item)), 60)
    }
  }

  private quoteForSearch(item: { symbol: string; companyName: string; exchange: 'NSE' }): StockQuote {
    return {
      symbol: item.symbol,
      companyName: item.companyName,
      exchange: item.exchange,
      currency: 'INR',
      price: null,
      change: null,
      changePercent: null,
      marketStatus: 'Status Unknown',
      open: null,
      previousClose: null,
      dayHigh: null,
      dayLow: null,
      week52High: null,
      week52Low: null,
      volume: null,
      marketCap: null,
      source: 'Yahoo Finance-compatible source',
      status: 'UNAVAILABLE',
      asOf: null,
      delayMinutes: null,
      isMarketOpen: null,
    }
  }

  async getHistory(symbol: string, range = '1Y'): Promise<MarketHistory | null> {
    const normalized = normalizeSymbol(symbol)
    const providerSymbol = toProviderSymbol(normalized, 'NSE')
    const ranges: Record<string, { period: string; interval: string }> = {
      '1D': { period: '1d', interval: '5m' },
      '5D': { period: '5d', interval: '15m' },
      '1M': { period: '1mo', interval: '1d' },
      '3M': { period: '3mo', interval: '1d' },
      '6M': { period: '6mo', interval: '1d' },
      '1Y': { period: '1y', interval: '1d' },
      '2Y': { period: '2y', interval: '1d' },
      '5Y': { period: '5y', interval: '1wk' },
      'MAX': { period: 'max', interval: '1wk' },
    }
    const selected = ranges[range] ?? ranges['1Y']
    const cacheKey = `history:${providerSymbol}:${range}`
    const cached = getCached<MarketHistory | null>(cacheKey)
    if (cached) return cached
    if (cached === null) return null

    try {
      const response = await fetchJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(providerSymbol)}?range=${selected.period}&interval=${selected.interval}`)
      if (!response.ok) throw new Error(`Chart request failed: ${response.status}`)
      const payload = await response.json() as YahooChartResponse
      const result = payload.chart?.result?.[0]
      if (!result?.timestamp?.length) {
        setCached(cacheKey, null, 120)
        return null
      }
      const quote = result.indicators?.quote?.[0]
      const history: OHLCData[] = []
      result.timestamp.forEach((timestamp, index) => {
        const open = numberValue(quote?.open?.[index])
        const high = numberValue(quote?.high?.[index])
        const low = numberValue(quote?.low?.[index])
        const close = numberValue(quote?.close?.[index])
        if (open === null || high === null || low === null || close === null) return
        history.push({
          date: new Date(timestamp * 1000).toISOString(),
          open,
          high,
          low,
          close,
          volume: numberValue(quote?.volume?.[index]),
        })
      })
      if (!history.length) {
        setCached(cacheKey, null, 120)
        return null
      }
      const meta = result.meta ?? {}
      const asOfValue = numberValue(meta.regularMarketTime)
      const intraday = range === '1D' || range === '5D'
      const asOf = intraday && asOfValue
        ? new Date(asOfValue * 1000).toISOString()
        : history[history.length - 1].date.slice(0, 10)
      const status = intraday ? 'DELAYED' : 'EOD'
      const source = intraday ? 'Yahoo Finance-compatible chart API' : 'Yahoo Finance-compatible daily OHLCV'
      return setCached(cacheKey, { history, status, source, asOf, requestedRange: range }, getCacheSeconds('history', range === '1Y' || range === '5Y' ? 900 : 300))
    } catch (error) {
      setCached(cacheKey, null, 120)
      console.warn(`[market-data] Yahoo history unavailable for ${normalized} (${range}):`, error instanceof Error ? error.message : 'unknown provider error')
      return null
    }
  }

  async getQuote(symbol: string): Promise<StockQuote | null> {
    const normalized = normalizeSymbol(symbol)
    const providerSymbol = toProviderSymbol(normalized, 'NSE')
    const cacheKey = `quote:${providerSymbol}`
    const cached = getCached<StockQuote | null>(cacheKey)
    if (cached) return cached
    if (cached === null) return null
    try {
      const response = await fetchJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(providerSymbol)}?range=5d&interval=1d`)
      if (!response.ok) throw new Error(`Quote request failed: ${response.status}`)
      const payload = await response.json() as YahooChartResponse
      const result = payload.chart?.result?.[0]
      const meta = result?.meta
      if (!result || !meta) {
        setCached(cacheKey, null, 120)
        return null
      }
      const marketTime = numberValue(meta.regularMarketTime)
      const price = numberValue(meta.regularMarketPrice) ?? numberValue(meta.previousClose)
      const previousClose = numberValue(meta.chartPreviousClose) ?? numberValue(meta.previousClose)
      const change = price !== null && previousClose !== null ? price - previousClose : null
      const changePercent = change !== null && previousClose ? (change / previousClose) * 100 : null
      const marketState = typeof meta.marketState === 'string' ? meta.marketState : null
      const isMarketOpen = marketState ? ['REGULAR','PRE','PREPRE'].includes(marketState) : null
      const marketStatus = isMarketOpen === true
        ? 'Market Open'
        : isMarketOpen === false
          ? 'Market Closed'
          : 'Status Unknown'
      const quote: StockQuote = {
        symbol: normalized,
        companyName: getSymbolName(normalized) ?? String(meta.longName ?? meta.shortName ?? normalized),
        exchange: 'NSE',
        currency: 'INR',
        price,
        change,
        changePercent,
        marketStatus,
        open: numberValue(meta.regularMarketOpen),
        previousClose,
        dayHigh: numberValue(meta.regularMarketDayHigh),
        dayLow: numberValue(meta.regularMarketDayLow),
        week52High: numberValue(meta.fiftyTwoWeekHigh),
        week52Low: numberValue(meta.fiftyTwoWeekLow),
        volume: numberValue(meta.regularMarketVolume),
        marketCap: null,
        source: 'Yahoo Finance-compatible chart API',
        status: 'DELAYED',
        asOf: marketTime ? new Date(marketTime * 1000).toISOString() : null,
        delayMinutes: null,
        isMarketOpen,
      }
      return setCached(cacheKey, quote, getCacheSeconds('quote', 60))
    } catch (error) {
      setCached(cacheKey, null, 120)
      console.warn(`[market-data] Yahoo quote unavailable for ${normalized}:`, error instanceof Error ? error.message : 'unknown provider error')
      return null
    }
  }

  async getStock(symbol: string): Promise<StockProfile | null> {
    const [providerQuote, historyResult] = await Promise.all([
      this.getQuote(symbol),
      this.getHistory(symbol, '2Y'),
    ])
    if (!historyResult?.history.length) return null
    const quote = providerQuote ?? this.quoteFromHistory(symbol, historyResult.history)
    if (!quote) return null
    const snapshot = calculateTechnicalIndicators(historyResult.history)
    return {
      quote,
      fundamentals: null,
      fundamentalsSource: 'UNAVAILABLE',
      history: historyResult.history,
      dataSource: 'REAL',
      technicals: {
        rsi: snapshot.rsi14,
        macd: snapshot.macd,
        sma20: snapshot.sma20,
        sma50: snapshot.sma50,
        sma200: snapshot.sma200,
        ema20: snapshot.ema20,
        bollingerUpper: snapshot.bollingerUpper,
        bollingerLower: snapshot.bollingerLower,
        atr: snapshot.atr14,
        ema50: snapshot.ema50,
        macdSignal: snapshot.macdSignal,
        return1m: snapshot.return1m,
        return3m: snapshot.return3m,
        return6m: snapshot.return6m,
        return1y: snapshot.return1y,
        momentum: snapshot.momentum,
        trend: snapshot.trend,
        volatility: snapshot.volatility,
        volume: snapshot.volume,
      },
      score: null,
    }
  }

  async getStocks(symbols: string[]): Promise<StockProfile[]> {
    const profiles = await Promise.all(symbols.map((symbol) => this.getStock(symbol)))
    return profiles.filter((profile): profile is StockProfile => profile !== null)
  }

  private quoteFromHistory(symbol: string, history: OHLCData[]): StockQuote | null {
    if (!history.length) return null
    const latest = history[history.length - 1]
    const previous = history.length > 1 ? history[history.length - 2] : null
    const change = previous ? latest.close - previous.close : null
    const highLowBars = history.slice(-252)
    return {
      symbol: symbol.trim().toUpperCase(),
      companyName: getSymbolName(symbol) ?? symbol.trim().toUpperCase(),
      exchange: 'NSE',
      currency: 'INR',
      price: latest.close,
      change,
      changePercent: change !== null && previous?.close ? (change / previous.close) * 100 : null,
      marketStatus: 'Status Unknown',
      open: latest.open,
      previousClose: previous?.close ?? null,
      dayHigh: latest.high,
      dayLow: latest.low,
      week52High: history.length >= 252 ? Math.max(...highLowBars.map((bar) => bar.high)) : null,
      week52Low: history.length >= 252 ? Math.min(...highLowBars.map((bar) => bar.low)) : null,
      volume: latest.volume,
      marketCap: null,
      source: 'Yahoo Finance historical daily data',
      status: 'EOD',
      asOf: latest.date.slice(0, 10),
      delayMinutes: null,
      isMarketOpen: null,
    }
  }
}
