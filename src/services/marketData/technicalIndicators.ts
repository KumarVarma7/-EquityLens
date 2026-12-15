import type { OHLCData } from './types'

export interface TechnicalSnapshot {
  sma20: number | null
  sma50: number | null
  sma200: number | null
  ema20: number | null
  ema50: number | null
  rsi14: number | null
  macd: number | null
  macdSignal: number | null
  bollingerUpper: number | null
  bollingerLower: number | null
  atr14: number | null
  return1m: number | null
  return3m: number | null
  return6m: number | null
  return1y: number | null
  momentum: 'Constructive' | 'Neutral' | 'Cautious' | null
  trend: 'Uptrend' | 'Sideways' | 'Downtrend' | null
  volatility: 'Low' | 'Moderate' | 'High' | null
  volume: 'Below average' | 'Average' | 'Above average' | null
}

function sma(values: number[], period: number): number | null {
  if (values.length < period) return null
  return values.slice(-period).reduce((sum, value) => sum + value, 0) / period
}

function ema(values: number[], period: number): number | null {
  if (values.length < period) return null
  const multiplier = 2 / (period + 1)
  let value = values.slice(0, period).reduce((sum, item) => sum + item, 0) / period
  for (let i = period; i < values.length; i++) value = (values[i] - value) * multiplier + value
  return value
}

function rsi(values: number[], period = 14): number | null {
  if (values.length < period + 1) return null
  let gains = 0
  let losses = 0
  for (let i = values.length - period; i < values.length; i++) {
    const change = values[i] - values[i - 1]
    if (change >= 0) gains += change
    else losses += Math.abs(change)
  }
  if (losses === 0) return 100
  const rs = gains / losses
  return 100 - (100 / (1 + rs))
}

function macdLine(values: number[]): { macd: number | null; signal: number | null } {
  if (values.length < 26) return { macd: null, signal: null }
  const fast = ema(values, 12)
  const slow = ema(values, 26)
  if (fast === null || slow === null) return { macd: null, signal: null }
  const macd = fast - slow
  const fastSeries = values.map((_, index) => index >= 11 ? ema(values.slice(0, index + 1), 12) : null).filter((value): value is number => value !== null)
  const slowSeries = values.map((_, index) => index >= 25 ? ema(values.slice(0, index + 1), 26) : null).filter((value): value is number => value !== null)
  const seriesLength = Math.min(fastSeries.length, slowSeries.length)
  const macdSeries = Array.from({ length: seriesLength }, (_, i) =>
    fastSeries[fastSeries.length - seriesLength + i] - slowSeries[slowSeries.length - seriesLength + i]
  )
  const signal = macdSeries.length >= 9 ? ema(macdSeries, 9) : null
  return { macd, signal }
}

function atr(history: OHLCData[], period = 14): number | null {
  if (history.length < period + 1) return null
  let sum = 0
  for (let i = history.length - period; i < history.length; i++) {
    const current = history[i]
    const previousClose = history[i - 1].close
    sum += Math.max(current.high - current.low, Math.abs(current.high - previousClose), Math.abs(current.low - previousClose))
  }
  return sum / period
}

function periodReturn(history: OHLCData[], observations: number): number | null {
  if (history.length <= observations) return null
  const start = history[history.length - 1 - observations].close
  const end = history[history.length - 1].close
  if (!start) return null
  return ((end - start) / start) * 100
}

export function calculateTechnicalIndicators(history: OHLCData[]): TechnicalSnapshot {
  const closes = history.map((item) => item.close)
  const window20 = closes.slice(-20)
  const sma20 = sma(closes, 20)
  const sma50 = sma(closes, 50)
  const sma200 = sma(closes, 200)
  const sma20Value = sma(window20, 20)
  let upper: number | null = null
  let lower: number | null = null
  if (sma20Value !== null && window20.length === 20) {
    const variance = window20.reduce((sum, value) => sum + ((value - sma20Value) ** 2), 0) / window20.length
    const deviation = Math.sqrt(variance) * 2
    upper = sma20Value + deviation
    lower = sma20Value - deviation
  }
  const macd = macdLine(closes)
  const rsi14 = rsi(closes)
  const atr14 = atr(history)
  const latestClose = closes[closes.length - 1]
  const sma50Value = sma50
  const volumeHistory = history.slice(-21)
  const lastVolume = volumeHistory[volumeHistory.length - 1]?.volume
  const previousVolumes = volumeHistory.slice(0, -1).map((item) => item.volume)
  const averageVolume = previousVolumes.length === 20 && previousVolumes.every((value): value is number => value !== null)
    ? previousVolumes.reduce((sum, value) => sum + value, 0) / previousVolumes.length
    : null
  const volume = lastVolume !== null && lastVolume !== undefined && averageVolume !== null && averageVolume > 0
    ? lastVolume > averageVolume * 1.2 ? 'Above average' : lastVolume < averageVolume * 0.8 ? 'Below average' : 'Average'
    : null
  return {
    sma20,
    sma50,
    sma200,
    ema20: ema(closes, 20),
    ema50: ema(closes, 50),
    rsi14,
    macd: macd.macd,
    macdSignal: macd.signal,
    bollingerUpper: upper,
    bollingerLower: lower,
    atr14,
    return1m: periodReturn(history, 21),
    return3m: periodReturn(history, 63),
    return6m: periodReturn(history, 126),
    return1y: periodReturn(history, 252),
    momentum: rsi14 === null ? null : rsi14 >= 70 || rsi14 <= 30 ? 'Cautious' : 'Neutral',
    trend: sma50Value === null || latestClose === undefined
      ? null
      : latestClose > sma50Value ? 'Uptrend' : latestClose < sma50Value ? 'Downtrend' : 'Sideways',
    volatility: atr14 === null || latestClose === undefined || latestClose <= 0
      ? null
      : atr14 / latestClose > 0.025 ? 'High' : atr14 / latestClose < 0.015 ? 'Low' : 'Moderate',
    volume,
  }
}
