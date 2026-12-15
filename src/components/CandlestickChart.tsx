'use client'
import { useEffect, useMemo, useState } from 'react'
import type { DataStatus, OHLCData } from '@/services/marketData/types'
import { formatDataTimestamp } from './DataSourceBadge'

const periods = ['1D', '5D', '1M', '3M', '6M', '1Y', '5Y', 'MAX']

export function CandlestickChart({ data, demo = false }: { data: OHLCData[]; demo?: boolean }) {
  const [period, setPeriod] = useState('3M')
  const [mode, setMode] = useState<'Candlestick' | 'Line'>('Candlestick')
  const [hover, setHover] = useState<OHLCData | null>(null)
  const [rangeData, setRangeData] = useState<OHLCData[]>(demo ? data : [])
  const [loading, setLoading] = useState(false)
  const [rangeError, setRangeError] = useState('')
  const [rangeSource, setRangeSource] = useState('')
  const [rangeStatus, setRangeStatus] = useState<DataStatus | ''>('')
  const [rangeAsOf, setRangeAsOf] = useState<string | null>(null)

  useEffect(() => {
    if (demo) {
      setRangeData(data)
      setLoading(false)
      setRangeError('')
      setRangeSource('EquityLens Mock Provider')
      setRangeStatus('DEMO')
      setRangeAsOf(null)
      return
    }
    const symbol = window.location.pathname.split('/').pop()
    if (!symbol) return
    let active = true
    setLoading(true)
    setRangeError('')
    setRangeData([])
    setRangeSource('')
    setRangeStatus('')
    setRangeAsOf(null)
    fetch(`/api/market/history?symbol=${encodeURIComponent(symbol)}&range=${encodeURIComponent(period)}`)
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('Unavailable')))
      .then((payload) => {
        if (active && Array.isArray(payload.history) && payload.history.length) {
          setRangeData(payload.history)
          setRangeSource(payload.source ?? 'Market data provider')
          setRangeStatus(payload.status ?? 'UNAVAILABLE')
          setRangeAsOf(payload.asOf ?? null)
          setHover(null)
        } else if (active) setRangeError('Historical data unavailable for this range.')
      })
      .catch(() => { if (active) setRangeError('Historical data unavailable for this range.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [period, demo, data])

  const chartData = useMemo(() => {
    return rangeData
  }, [rangeData])

  const width = 900
  const height = 300
  const padding = { top: 18, right: 58, bottom: 32, left: 8 }
  const values = chartData.flatMap((item) => [item.high, item.low])
  const max = values.length ? Math.max(...values) : 1
  const min = values.length ? Math.min(...values) : 0
  const range = max - min || 1
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom
  const x = (index: number) => padding.left + (index / Math.max(chartData.length - 1, 1)) * plotWidth
  const y = (value: number) => padding.top + ((max - value) / range) * plotHeight

  const linePoints = chartData.map((item, index) => `${x(index)},${y(item.close)}`).join(' ')

  return (
    <div>
      <div className="chart-toolbar">
        <div className="periods" role="group" aria-label="Chart period">
          {periods.map((item) => <button className={period === item ? 'active' : ''} type="button" key={item} onClick={() => setPeriod(item)}>{item}</button>)}
        </div>
        <div className="periods" role="group" aria-label="Chart type">
          {(['Candlestick', 'Line'] as const).map((item) => <button className={mode === item ? 'active' : ''} type="button" key={item} onClick={() => setMode(item)}>{item}</button>)}
        </div>
      </div>
      <div className="chart-data-status">
        <span className={`data-source-badge source-${(demo ? 'DEMO' : rangeStatus || 'UNAVAILABLE').toLowerCase()}`}>{demo ? 'DEMO DATA' : `${rangeStatus || 'LOADING'} DATA`}</span>
        <span>{demo ? 'Illustrative only' : rangeSource || 'Waiting for provider data'}</span>
        {rangeAsOf && <span>{formatDataTimestamp(rangeAsOf, rangeStatus || 'UNAVAILABLE')}</span>}
      </div>
      <div className="chart-shell">
        {loading && <div className="chart-loading">Loading provider data…</div>}
        {rangeError && <div className="chart-loading">{rangeError}</div>}
        {hover && <div className="chart-tooltip">O ₹{hover.open.toFixed(2)} · H ₹{hover.high.toFixed(2)} · L ₹{hover.low.toFixed(2)} · C ₹{hover.close.toFixed(2)}</div>}
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${mode} price chart`} onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          const localX = ((event.clientX - rect.left) / rect.width) * width
          const index = Math.max(0, Math.min(chartData.length - 1, Math.round(((localX - padding.left) / plotWidth) * (chartData.length - 1))))
          setHover(chartData[index] ?? null)
        }} onMouseLeave={() => setHover(null)}>
          {[0, 1, 2, 3, 4].map((line) => (
            <g key={line}>
              <line x1={padding.left} x2={width - padding.right} y1={padding.top + line * plotHeight / 4} y2={padding.top + line * plotHeight / 4} className="grid-line" />
              <text x={width - padding.right + 6} y={padding.top + line * plotHeight / 4 + 3} fill="var(--aq-muted)" fontSize="9">{(max - (range * line / 4)).toFixed(2)}</text>
            </g>
          ))}
          {hover && chartData.length > 0 && (() => {
            const index = chartData.indexOf(hover)
            return <line x1={x(index)} x2={x(index)} y1={padding.top} y2={padding.top + plotHeight} stroke="var(--aq-accent)" strokeWidth="1" strokeDasharray="3 3" />
          })()}
          {mode === 'Line' ? (
            <polyline points={linePoints} fill="none" stroke="#67e8ad" strokeWidth="3" strokeLinejoin="round" />
          ) : chartData.map((item, index) => {
            const step = plotWidth / Math.max(chartData.length - 1, 1)
            const candleWidth = Math.max(2, Math.min(8, step * 0.58))
            const positive = item.close >= item.open
            return (
              <g key={`${item.date}-${index}`} onMouseEnter={() => setHover(item)} onMouseLeave={() => setHover(null)}>
                <line x1={x(index)} x2={x(index)} y1={y(item.high)} y2={y(item.low)} stroke={positive ? '#67e8ad' : '#ff7187'} strokeWidth="1.2" />
                <rect x={x(index) - candleWidth / 2} y={Math.min(y(item.open), y(item.close))} width={candleWidth} height={Math.max(2, Math.abs(y(item.open) - y(item.close)))} fill={positive ? '#67e8ad' : '#ff7187'} rx="1" />
              </g>
            )
          })}
          {chartData.length > 0 && [0, 0.25, 0.5, 0.75, 1].map((fraction) => {
            const index = Math.round(fraction * (chartData.length - 1))
            const date = new Date(chartData[index].date)
            return (
              <text key={`${fraction}-${chartData[index].date}`} x={x(index)} y={height - 10} textAnchor={fraction === 0 ? 'start' : fraction === 1 ? 'end' : 'middle'} fill="var(--aq-muted)" fontSize="9">
                {date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
              </text>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
