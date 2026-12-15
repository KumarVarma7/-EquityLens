import type {
  MarketDataProvider,
  MarketHistory,
  OHLCData,
  StockProfile,
  StockQuote,
} from './types'

type DemoStock = {
  symbol: string
  companyName: string
  price: number
  change: number
  changePercent: number
  seed: number
}

const demoStocks: DemoStock[] = [
  { symbol: 'NALCO', companyName: 'National Aluminium Company', price: 436.2, change: 8.7, changePercent: 2.03, seed: 2 },
  { symbol: 'CUPID', companyName: 'Cupid Limited', price: 351.84, change: -4.8, changePercent: -1.35, seed: 7 },
  { symbol: 'TATASTEEL', companyName: 'Tata Steel Limited', price: 176.32, change: 1.24, changePercent: 0.71, seed: 11 },
  { symbol: 'HCC', companyName: 'Hindustan Construction Company', price: 42.18, change: 0.86, changePercent: 2.08, seed: 16 },
  { symbol: 'SANDUMA', companyName: 'Sandur Manganese & Iron Ores', price: 584.6, change: -6.25, changePercent: -1.06, seed: 23 },
  { symbol: 'SUZLON', companyName: 'Suzlon Energy Limited', price: 67.45, change: 1.16, changePercent: 1.75, seed: 29 },
]

function makeHistory(stock: DemoStock): OHLCData[] {
  const days = 90
  let close = stock.price * 0.82
  return Array.from({ length: days }, (_, i) => {
    const trend = i * 0.0019 * stock.price
    const wave = Math.sin((i + stock.seed) * 0.23) * stock.price * 0.012
    const open = close
    close = stock.price * 0.82 + trend + wave
    const high = Math.max(open, close) + stock.price * (0.006 + ((i + stock.seed) % 4) * 0.0018)
    const low = Math.min(open, close) - stock.price * (0.007 + ((i * 3 + stock.seed) % 5) * 0.0015)
    const date = new Date(2026, 2, 1 + i)
    return {
      date: date.toISOString().slice(0, 10),
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: 1800000 + ((i * 137421 + stock.seed * 90321) % 6200000),
    }
  })
}

function profileFor(stock: DemoStock): StockProfile {
  const quote: StockQuote = {
    ...stock,
    currency: 'INR',
    exchange: 'NSE',
    marketStatus: 'Market Closed',
    open: stock.price - stock.change * 0.35,
    previousClose: stock.price - stock.change,
    dayHigh: stock.price + stock.price * 0.018,
    dayLow: stock.price - stock.price * 0.021,
    week52High: stock.price * 1.23,
    week52Low: stock.price * 0.68,
    volume: 3200000 + stock.seed * 51000,
    marketCap: stock.price * (36000000 + stock.seed * 2300000),
    source: 'EquityLens Mock Provider',
    status: 'DEMO',
    asOf: '2026-03-31T09:15:00+05:30',
    delayMinutes: null,
    isMarketOpen: false,
  }

  const fundamentals = {
    marketCap: stock.price * (36000000 + stock.seed * 2300000),
    pe: 12.8 + stock.seed * 0.32,
    pb: 2.1 + (stock.seed % 5) * 0.24,
    eps: stock.price / (12.8 + stock.seed * 0.32),
    roe: 14.2 + (stock.seed % 7) * 1.1,
    roce: 16.8 + (stock.seed % 6) * 1.35,
    debtEquity: 0.18 + (stock.seed % 8) * 0.09,
    dividendYield: 1.4 + (stock.seed % 5) * 0.45,
    bookValue: stock.price / (2.1 + (stock.seed % 5) * 0.24),
    operatingMargin: 18.6 + (stock.seed % 4) * 2.1,
    netProfitMargin: 10.2 + (stock.seed % 6) * 1.25,
    revenueGrowth: 8.4 + (stock.seed % 9) * 1.7,
    profitGrowth: 11.6 + (stock.seed % 8) * 2.25,
    epsGrowth: 9.8 + (stock.seed % 7) * 2.4,
  }

  return {
    quote,
    fundamentals,
    fundamentalsSource: 'DEMO',
    technicals: {
      rsi: 58 + (stock.seed % 9) - 4,
      macd: 1.8 + (stock.seed % 5) * 0.3,
      sma20: stock.price * 0.982,
      sma50: stock.price * 0.954,
      sma200: stock.price * 0.891,
      ema20: stock.price * 0.988,
      bollingerUpper: stock.price * 1.048,
      bollingerLower: stock.price * 0.952,
      atr: stock.price * 0.019,
      ema50: stock.price * 0.94,
      macdSignal: 1.5,
      return1m: 3.1,
      return3m: 8.4,
      return6m: 14.2,
      return1y: 21.6,
      momentum: stock.changePercent >= 1 ? 'Constructive' : stock.changePercent <= -1 ? 'Cautious' : 'Neutral',
      trend: stock.changePercent >= 0 ? 'Uptrend' : 'Sideways',
      volatility: 'Moderate',
      volume: 'Above average',
    },
    score: {
      overall: 68 + (stock.seed % 11),
      fundamental: 78 + (stock.seed % 9),
      growth: 82 + (stock.seed % 8),
      profitability: 74 + (stock.seed % 10),
      valuation: 58 + (stock.seed % 12),
      technical: 66 + (stock.seed % 11),
      momentum: 64 + (stock.seed % 13),
      financialHealth: 72 + (stock.seed % 10),
      risk: 61 + (stock.seed % 9),
      methodology: 'Deterministic demo score based on stored mock growth, profitability, valuation, technical and financial-health factors.',
    },
    history: makeHistory(stock),
    dataSource: 'DEMO',
  }
}

export class MockMarketDataProvider implements MarketDataProvider {
  async searchStocks(query: string): Promise<StockQuote[]> {
    const normalized = query.trim().toUpperCase()
    if (!normalized) return demoStocks.map((stock) => profileFor(stock).quote)
    return demoStocks
      .filter((stock) => stock.symbol.includes(normalized) || stock.companyName.toUpperCase().includes(normalized))
      .map((stock) => profileFor(stock).quote)
  }

  async getStock(symbol: string): Promise<StockProfile | null> {
    const normalized = symbol.trim().toUpperCase()
    const stock = demoStocks.find((item) => item.symbol === normalized)
    return stock ? profileFor(stock) : null
  }

  async getQuote(symbol: string): Promise<StockQuote | null> {
    const profile = await this.getStock(symbol)
    return profile?.quote ?? null
  }

  async getHistory(symbol: string, range = '3M'): Promise<MarketHistory | null> {
    const profile = await this.getStock(symbol)
    if (!profile) return null
    const counts: Record<string, number> = { '1D': 12, '5D': 20, '1M': 24, '3M': 45, '6M': 60 }
    const history = counts[range] ? profile.history.slice(-counts[range]) : profile.history
    return {
      history,
      status: 'DEMO',
      source: 'EquityLens Mock Provider',
      asOf: profile.quote.asOf,
      requestedRange: range,
    }
  }

  async getStocks(symbols: string[]): Promise<StockProfile[]> {
    const profiles = await Promise.all(symbols.map((symbol) => this.getStock(symbol)))
    return profiles.filter((profile): profile is StockProfile => profile !== null)
  }
}
