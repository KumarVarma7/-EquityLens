export type DataStatus = 'LIVE' | 'DELAYED' | 'EOD' | 'DEMO' | 'UNAVAILABLE'

export interface StockQuote {
  symbol: string
  companyName: string
  exchange: 'NSE'
  currency: 'INR'
  price: number | null
  change: number | null
  changePercent: number | null
  marketStatus: 'Market Closed' | 'Market Open' | 'Status Unknown'
  open: number | null
  previousClose: number | null
  dayHigh: number | null
  dayLow: number | null
  week52High: number | null
  week52Low: number | null
  volume: number | null
  marketCap: number | null
  source: string
  status: DataStatus
  asOf: string | null
  delayMinutes: number | null
  isMarketOpen: boolean | null
}

export interface OHLCData {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number | null
}

export interface MarketHistory {
  history: OHLCData[]
  status: DataStatus
  source: string
  asOf: string | null
  requestedRange: string
}

export interface Fundamentals {
  marketCap: number
  pe: number
  pb: number
  eps: number
  roe: number
  roce: number
  debtEquity: number
  dividendYield: number
  bookValue: number
  operatingMargin: number
  netProfitMargin: number
  revenueGrowth: number
  profitGrowth: number
  epsGrowth: number
}

export interface Technicals {
  rsi: number | null
  macd: number | null
  sma20: number | null
  sma50: number | null
  sma200: number | null
  ema20: number | null
  bollingerUpper: number | null
  bollingerLower: number | null
  atr: number | null
  ema50: number | null
  macdSignal: number | null
  return1m: number | null
  return3m: number | null
  return6m: number | null
  return1y: number | null
  momentum: 'Constructive' | 'Neutral' | 'Cautious' | null
  trend: 'Uptrend' | 'Sideways' | 'Downtrend' | null
  volatility: 'Low' | 'Moderate' | 'High' | null
  volume: 'Below average' | 'Average' | 'Above average' | null
}

export interface StockScore {
  overall: number
  fundamental: number
  growth: number
  profitability: number
  valuation: number
  technical: number
  momentum: number
  financialHealth: number
  risk: number
  methodology: string
}

export interface StockProfile {
  quote: StockQuote
  fundamentals: Fundamentals | null
  fundamentalsSource: 'DEMO' | 'UNAVAILABLE'
  technicals: Technicals
  score: StockScore | null
  history: OHLCData[]
  dataSource: 'DEMO' | 'REAL'
}

export interface MarketDataProvider {
  searchStocks(query: string): Promise<StockQuote[]>
  getQuote(symbol: string): Promise<StockQuote | null>
  getHistory(symbol: string, range?: string): Promise<MarketHistory | null>
  getStock(symbol: string): Promise<StockProfile | null>
  getStocks(symbols: string[]): Promise<StockProfile[]>
}
