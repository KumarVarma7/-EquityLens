import { getCacheSeconds, getOrLoad } from './cache'
import { EodhdMarketDataProvider } from './eodhdProvider'
import { YahooMarketDataProvider } from './yahooProvider'
import { normalizeSymbol } from './symbol'
import type { MarketDataProvider, MarketHistory, StockProfile, StockQuote } from './types'

export class MarketDataService implements MarketDataProvider {
  private readonly providers: MarketDataProvider[]

  constructor() {
    const providers: MarketDataProvider[] = []
    if (process.env.MARKET_DATA_EODHD_API_TOKEN) providers.push(new EodhdMarketDataProvider())
    providers.push(new YahooMarketDataProvider())
    this.providers = providers
  }

  async searchStocks(query: string): Promise<StockQuote[]> {
    const key = `service:search:${query.trim().toUpperCase()}`
    return getOrLoad(key, getCacheSeconds('search', 300), 60, async () => {
      for (const provider of this.providers) {
        const results = await provider.searchStocks(query).catch(() => [])
        if (results.length) return results
      }
      return []
    })
  }

  async getQuote(symbol: string): Promise<StockQuote | null> {
    const normalized = normalizeSymbol(symbol)
    const key = `service:quote:${normalized}`
    return getOrLoad(key, getCacheSeconds('quote', 60), 120, async () => {
      for (const provider of this.providers) {
        const quote = await provider.getQuote(normalized).catch(() => null)
        if (quote?.price !== null && quote?.price !== undefined) return quote
      }
      return null
    })
  }

  async getHistory(symbol: string, range = '1Y'): Promise<MarketHistory | null> {
    const normalized = normalizeSymbol(symbol)
    const key = `service:history:${normalized}:${range}`
    return getOrLoad(key, getCacheSeconds('history', 900), 120, async () => {
      for (const provider of this.providers) {
        const history = await provider.getHistory(normalized, range).catch(() => null)
        if (history?.history.length) return history
      }
      return null
    })
  }

  async getStock(symbol: string): Promise<StockProfile | null> {
    const normalized = normalizeSymbol(symbol)
    const key = `service:profile:${normalized}`
    return getOrLoad(key, getCacheSeconds('quote', 60), 120, async () => {
      for (const provider of this.providers) {
        const profile = await provider.getStock(normalized).catch(() => null)
        if (profile?.quote.price !== null && profile?.quote.price !== undefined && profile.history.length) return profile
      }
      return null
    })
  }

  async getStocks(symbols: string[]): Promise<StockProfile[]> {
    const profiles = await Promise.all(symbols.map((symbol) => this.getStock(symbol)))
    return profiles.filter((profile): profile is StockProfile => profile !== null)
  }
}
