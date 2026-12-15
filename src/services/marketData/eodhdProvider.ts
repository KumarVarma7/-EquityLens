import { canRequestProvider, coolDownProvider, getCacheSeconds, getOrLoad } from './cache'
import { calculateTechnicalIndicators } from './technicalIndicators'
import { getSymbolName, normalizeSymbol, searchKnownSymbols, toEodhdSymbol } from './symbol'
import type { MarketDataProvider, MarketHistory, OHLCData, StockProfile, StockQuote } from './types'

type EodhdQuoteResponse = {
  code?: string
  timestamp?: number
  open?: number
  high?: number
  low?: number
  close?: number
  volume?: number
  previousClose?: number
  change?: number
  change_p?: number
}

type EodhdBar = {
  date?: string
  open?: number
  high?: number
  low?: number
  close?: number
  volume?: number
}

const providerName = 'EODHD'
const requestTimeoutMs = 10_000

function numeric(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function cacheDuration(variable: 'quote' | 'history', fallback: number): number {
  return getCacheSeconds(variable, fallback)
}

async function fetchProviderJson<T>(url: string): Promise<T> {
  if (!canRequestProvider(providerName)) throw new Error('EODHD provider is cooling down after a recent failure.')
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs)
  try {
    const response = await fetch(url, { cache: 'no-store', signal: controller.signal })
    if (response.status === 429 || response.status === 402) {
      coolDownProvider(providerName, 24 * 60 * 60 * 1000)
      throw new Error(`EODHD quota limit reached (HTTP ${response.status}).`)
    }
    if (response.status === 401 || response.status === 403) {
      coolDownProvider(providerName, 30 * 60 * 1000)
      throw new Error(`EODHD access denied (HTTP ${response.status}).`)
    }
    if (!response.ok) {
      coolDownProvider(providerName, 60_000)
      throw new Error(`EODHD request failed (HTTP ${response.status}).`)
    }
    const payload = await response.json() as T | { error?: string; message?: string }
    if (!Array.isArray(payload) && typeof payload === 'object' && payload !== null && ('error' in payload || 'message' in payload)) {
      throw new Error('EODHD returned an error payload.')
    }
    return payload as T
  } catch (error) {
    if (!(error instanceof Error && error.message.startsWith('EODHD '))) coolDownProvider(providerName, 60_000)
    throw error
  } finally {
    clearTimeout(timeout)
  }
}

export class EodhdMarketDataProvider implements MarketDataProvider {
  private readonly token = process.env.MARKET_DATA_EODHD_API_TOKEN

  async searchStocks(query: string): Promise<StockQuote[]> {
    const known = searchKnownSymbols(query)
    if (known.length) return known.map((item) => this.emptySearchQuote(item.symbol, item.companyName))
    return []
  }

  async getQuote(symbol: string): Promise<StockQuote | null> {
    if (!this.token) return null
    const normalized = normalizeSymbol(symbol)
    const providerSymbol = toEodhdSymbol(normalized)
    const key = `eodhd:quote:${providerSymbol}`
    try {
      return await getOrLoad(key, cacheDuration('quote', 60), 120, async () => {
        const url = `https://eodhd.com/api/real-time/${encodeURIComponent(providerSymbol)}?api_token=${encodeURIComponent(this.token!)}&fmt=json`
        const result = await fetchProviderJson<EodhdQuoteResponse>(url)
        const price = numeric(result.close)
        if (price === null) return null
        const timestamp = numeric(result.timestamp)
        return {
          symbol: normalized,
          companyName: getSymbolName(normalized) ?? normalized,
          exchange: 'NSE',
          currency: 'INR',
          price,
          change: numeric(result.change),
          changePercent: numeric(result.change_p),
          marketStatus: 'Status Unknown',
          open: numeric(result.open),
          previousClose: numeric(result.previousClose),
          dayHigh: numeric(result.high),
          dayLow: numeric(result.low),
          week52High: null,
          week52Low: null,
          volume: numeric(result.volume),
          marketCap: null,
          source: 'EODHD delayed global equities API',
          status: 'DELAYED',
          asOf: timestamp ? new Date(timestamp * 1000).toISOString() : null,
          delayMinutes: null,
          isMarketOpen: null,
        } satisfies StockQuote
      })
    } catch (error) {
      console.warn(`[market-data] ${providerName} quote unavailable for ${normalized}:`, error instanceof Error ? error.message : 'unknown provider error')
      return null
    }
  }

  async getHistory(symbol: string, range = '1Y'): Promise<MarketHistory | null> {
    if (!this.token) return null
    const normalized = normalizeSymbol(symbol)
    const providerSymbol = toEodhdSymbol(normalized)
    const key = `eodhd:history:${providerSymbol}:${range}`
    const periods: Record<string, number | null> = {
      '1D': 0,
      '5D': 0,
      '1M': 31,
      '3M': 93,
      '6M': 186,
      '1Y': 366,
      '5Y': 1826,
      MAX: null,
    }
    if (!(range in periods)) return null
    if (range === '1D' || range === '5D' || range === '5Y' || range === 'MAX') return null
    try {
      return await getOrLoad(key, cacheDuration('history', 21_600), 300, async () => {
        const from = periods[range] === null
          ? ''
          : `&from=${new Date(Date.now() - periods[range]! * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)}`
        const url = `https://eodhd.com/api/eod/${encodeURIComponent(providerSymbol)}?api_token=${encodeURIComponent(this.token!)}&fmt=json&period=d${from}`
        const payload = await fetchProviderJson<EodhdBar[]>(url)
        if (!Array.isArray(payload)) return null
        const history: OHLCData[] = payload.flatMap((bar) => {
          const open = numeric(bar.open)
          const high = numeric(bar.high)
          const low = numeric(bar.low)
          const close = numeric(bar.close)
          if (!bar.date || open === null || high === null || low === null || close === null) return []
          return [{ date: bar.date, open, high, low, close, volume: numeric(bar.volume) }]
        })
        history.sort((left, right) => left.date.localeCompare(right.date))
        if (!history.length) return null
        const last = history[history.length - 1]
        return {
          history,
          status: 'EOD',
          source: 'EODHD end-of-day historical data',
          asOf: last.date,
          requestedRange: range,
        } satisfies MarketHistory
      })
    } catch (error) {
      console.warn(`[market-data] ${providerName} history unavailable for ${normalized} (${range}):`, error instanceof Error ? error.message : 'unknown provider error')
      return null
    }
  }

  async getStock(symbol: string): Promise<StockProfile | null> {
    const normalized = normalizeSymbol(symbol)
    const [delayedQuote, historyResult] = await Promise.all([
      this.getQuote(normalized),
      this.getHistory(normalized, '1Y'),
    ])
    if (!historyResult?.history.length) return null
    const history = historyResult.history
    const eodFallback = delayedQuote ? null : this.quoteFromHistory(normalized, history)
    const quote = delayedQuote ?? eodFallback
    if (!quote) return null

    const indicators = calculateTechnicalIndicators(history)
    return {
      quote,
      fundamentals: null,
      fundamentalsSource: 'UNAVAILABLE',
      technicals: {
        rsi: indicators.rsi14,
        macd: indicators.macd,
        sma20: indicators.sma20,
        sma50: indicators.sma50,
        sma200: indicators.sma200,
        ema20: indicators.ema20,
        ema50: indicators.ema50,
        macdSignal: indicators.macdSignal,
        bollingerUpper: indicators.bollingerUpper,
        bollingerLower: indicators.bollingerLower,
        atr: indicators.atr14,
        return1m: indicators.return1m,
        return3m: indicators.return3m,
        return6m: indicators.return6m,
        return1y: indicators.return1y,
        momentum: indicators.momentum,
        trend: indicators.trend,
        volatility: indicators.volatility,
        volume: indicators.volume,
      },
      score: null,
      history,
      dataSource: 'REAL',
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
    return {
      symbol,
      companyName: getSymbolName(symbol) ?? symbol,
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
      week52High: history.length >= 252 ? Math.max(...history.slice(-252).map((bar) => bar.high)) : null,
      week52Low: history.length >= 252 ? Math.min(...history.slice(-252).map((bar) => bar.low)) : null,
      volume: latest.volume,
      marketCap: null,
      source: 'EODHD end-of-day historical data',
      status: 'EOD',
      asOf: latest.date,
      delayMinutes: null,
      isMarketOpen: null,
    }
  }

  private emptySearchQuote(symbol: string, companyName: string): StockQuote {
    return {
      symbol,
      companyName,
      exchange: 'NSE',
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
      source: 'EODHD',
      status: 'UNAVAILABLE',
      asOf: null,
      delayMinutes: null,
      isMarketOpen: null,
    }
  }
}
