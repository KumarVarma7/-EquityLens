'use client'

import { useEffect, useState } from 'react'
import type { StockProfile } from '@/services/marketData/types'
import { CandlestickChart } from './CandlestickChart'
import { Financials } from './Financials'
import { MetricTooltip } from './MetricTooltip'
import { PositionTools } from './PositionTools'
import { StockHeader } from './StockHeader'
import { DataSourceBadge, formatDataTimestamp } from './DataSourceBadge'

const tabs = ['Overview', 'Chart', 'Financials', 'Technicals', 'News', 'Announcements', 'Projects & Orders', 'Corporate Actions', 'Risk Analysis', 'Peers']

const explanations: Record<string, string> = {
  'P/E': 'Price-to-Earnings compares the share price with earnings per share. A high P/E may reflect growth expectations or higher valuation.',
  'P/B': 'Price-to-Book compares market price with accounting book value per share.',
  'EPS': 'Earnings Per Share shows profit attributable to each outstanding share.',
  'ROE': 'Return on Equity measures profit generated from shareholders’ equity.',
  'ROCE': 'Return on Capital Employed measures how efficiently a company generates profit from operating capital.',
  'Debt/Equity': 'Compares borrowed funds with shareholders’ funds. Context and industry norms matter.',
  'RSI': 'Relative Strength Index measures recent momentum on a 0–100 scale.',
  'MACD': 'Moving Average Convergence Divergence tracks the difference between short- and long-term momentum.',
  'Dividend Yield': 'Annual dividends as a percentage of the current share price.',
  'EV/EBITDA': 'Compares enterprise value with operating earnings before interest, tax, depreciation and amortization.',
  'Free Cash Flow': 'Cash remaining after a company funds operating activities and capital investments.',
}

export function StockWorkspace({ profile }: { profile: StockProfile }) {
  const [activeTab, setActiveTab] = useState('Overview')
  const [mode, setMode] = useState<'simple' | 'advanced'>('simple')
  const [scoreKey, setScoreKey] = useState<string | null>(null)
  const [newsItems, setNewsItems] = useState<Array<{
    headline: string
    articleUrl: string
    source: string
    publicationAt: string | null
    categories: string[]
    sentiment: string
    sentimentConfidence: number
    summary: string
  }>>([])
  const [newsLoading, setNewsLoading] = useState(false)
  const [newsLimitation, setNewsLimitation] = useState('No permitted news provider is configured.')
  const { quote, fundamentals, technicals, score, history } = profile

  useEffect(() => {
    const saved = window.localStorage.getItem('equitylens-view-mode')
    if (saved === 'simple' || saved === 'advanced') setMode(saved)
    const onMode = (event: Event) => setMode((event as CustomEvent<'simple' | 'advanced'>).detail)
    window.addEventListener('equitylens-view-mode', onMode)
    return () => window.removeEventListener('equitylens-view-mode', onMode)
  }, [])

  useEffect(() => {
    if (activeTab !== 'News') return
    let active = true
    setNewsLoading(true)
    fetch(`/api/news?symbol=${encodeURIComponent(quote.symbol)}&pageSize=20`, { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('News unavailable')))
      .then((payload) => {
        if (!active) return
        setNewsItems(Array.isArray(payload.articles) ? payload.articles : [])
        setNewsLimitation(payload.limitation ?? '')
      })
      .catch(() => {
        if (active) setNewsLimitation('News provider request failed. No records are displayed.')
      })
      .finally(() => { if (active) setNewsLoading(false) })
    return () => { active = false }
  }, [activeTab, quote.symbol])

  const formatCrores = (value: number | null) => value === null ? '—' : `₹${(value / 10000000).toFixed(0)} Cr`
  const formatNumber = (value: number | null) => value === null ? '—' : new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value)
  const formatPrice = (value: number | null) => value === null ? '—' : `₹${value.toFixed(2)}`
  const scoreRows = score ? [
    ['Quality', score.fundamental],
    ['Growth', score.growth],
    ['Valuation', score.valuation],
    ['Momentum', score.momentum],
    ['Financial', score.financialHealth],
    ['Risk', score.risk],
  ] as const : []

  return (
    <div className="stock-workspace">
      {profile.dataSource === 'DEMO'
        ? <div className="demo-banner compact-demo">DEMO DATA <span>Mock market values for interface demonstration only. Not live market information.</span></div>
        : <div className="real-data-bar"><DataSourceBadge quote={quote} /><span>Source: {quote.source}</span><span>Updated: {formatDataTimestamp(quote.asOf, quote.status)}</span></div>}
      <StockHeader quote={quote} />
      <div className="stock-tabs" role="tablist" aria-label="Stock sections">
        {tabs.map((tab) => (
          <button role="tab" aria-selected={activeTab === tab} className={activeTab === tab ? 'active' : ''} type="button" key={tab} onClick={() => setActiveTab(tab)}>{tab}</button>
        ))}
      </div>

      {(activeTab === 'Overview' || activeTab === 'Chart') && (
        <div className="stock-chart-grid">
          <section className="terminal-panel chart-panel">
            <div className="panel-heading compact-heading"><div><span className="panel-kicker">PRICE PERFORMANCE</span><h2>{quote.symbol} / INR</h2></div><span className="demo-tag">{profile.dataSource === 'DEMO' ? 'DEMO DATA' : `${quote.status} DATA`}</span></div>
            <CandlestickChart data={history} demo={profile.dataSource === 'DEMO'} />
          </section>
          <aside className="terminal-panel score-panel">
            <div className="panel-heading compact-heading"><div><span className="panel-kicker">EXPLAINABLE</span><h2>EquityLens Score</h2></div><span className="score-period">100</span></div>
            {score ? <div className="premium-score">
              <div className="premium-score-ring" style={{ background: `conic-gradient(#58d6a2 0 ${score.overall}%, #202735 ${score.overall}% 100%)` }}>
                <div><strong>{score.overall}</strong><span>/100</span></div>
              </div>
              <div className="score-bars">
                {scoreRows.map(([label, value]) => (
                  <button type="button" className={scoreKey === label ? 'score-row active' : 'score-row'} key={label} onClick={() => setScoreKey(scoreKey === label ? null : label)}>
                    <span>{label}</span><div className="score-line"><i style={{ width: `${value}%` }} /></div><strong>{value}</strong>
                  </button>
                ))}
              </div>
            </div> : <div className="empty-terminal score-unavailable"><strong>EquityLens Score unavailable</strong><span>Verified provider fundamentals are not currently available.</span></div>}
            {score && scoreKey && <div className="score-explanation"><strong>{scoreKey}</strong><span>{scoreKey === 'Valuation' ? 'Derived from P/E, P/B and dividend context in this deterministic demo.' : `Derived from stored ${scoreKey.toLowerCase()} factors in the demo score methodology.`}</span></div>}
            {score && <p className="score-methodology">{score.methodology}</p>}
          </aside>
        </div>
      )}

      <section className="metric-strip" aria-label="Key stock metrics">
        {[
          ['Open', formatPrice(quote.open), null],
          ['High', formatPrice(quote.dayHigh), null],
          ['Low', formatPrice(quote.dayLow), null],
          ['Previous Close', formatPrice(quote.previousClose), null],
          ['52W High', formatPrice(quote.week52High), null],
          ['52W Low', formatPrice(quote.week52Low), null],
          ['Volume', formatNumber(quote.volume), null],
          ['Market Cap', formatCrores(quote.marketCap), null],
          ['P/E', fundamentals ? fundamentals.pe.toFixed(1) : '—', 'P/E'],
          ['ROE', fundamentals ? `${fundamentals.roe.toFixed(1)}%` : '—', 'ROE'],
        ].map(([label, value, explanationKey]) => (
          <div className="strip-metric" key={String(label)}>
            {explanationKey ? <MetricTooltip label={String(label)} explanation={explanations[String(explanationKey)]} /> : <span>{label}</span>}
            <strong>{value}</strong>
          </div>
        ))}
      </section>

      {(activeTab === 'Overview' || activeTab === 'Chart') && (
        <>
          <div className="health-grid">
            {fundamentals ? <>
            <section className="terminal-panel">
              <div className="panel-heading compact-heading"><div><span className="panel-kicker">{profile.fundamentalsSource === 'DEMO' ? 'DEMO FUNDAMENTALS' : 'FUNDAMENTALS'}</span><h2>Business Health</h2></div></div>
              <div className="health-metrics">
                <div><span>Revenue Growth</span><strong className="up">↑ {fundamentals.revenueGrowth.toFixed(1)}%</strong></div>
                <div><span>Profit Growth</span><strong className="up">↑ {fundamentals.profitGrowth.toFixed(1)}%</strong></div>
                <div><span>Operating Margin</span><strong>{fundamentals.operatingMargin.toFixed(1)}%</strong></div>
                <div><span>Debt / Equity</span><strong>{fundamentals.debtEquity.toFixed(2)}×</strong></div>
              </div>
            </section>
            <section className="terminal-panel what-means">
              <div className="panel-heading compact-heading"><div><span className="panel-kicker">BEGINNER VIEW</span><h2>What this means</h2></div></div>
              <ul>
                <li><span className="up">✓</span> Revenue growth is positive in the demo data.</li>
                <li><span className="up">✓</span> Profit growth is {fundamentals.profitGrowth >= fundamentals.revenueGrowth ? 'faster than' : 'not faster than'} revenue growth.</li>
                <li><span className={fundamentals.debtEquity < 1 ? 'up' : 'warning'}>{fundamentals.debtEquity < 1 ? '✓' : '⚠'}</span> Debt level is {fundamentals.debtEquity < 1 ? 'manageable' : 'worth monitoring'} in the simple health view.</li>
              </ul>
            </section>
            </> : <section className="terminal-panel empty-terminal"><strong>Fundamentals unavailable</strong><span>Only verified market and technical data are shown for this stock.</span></section>}
          </div>
          <PositionTools currentPrice={quote.price ?? 0} />
        </>
      )}

      {activeTab === 'Financials' && (fundamentals
        ? <Financials fundamentals={fundamentals} isDemo={profile.fundamentalsSource === 'DEMO'} />
        : <section className="terminal-panel empty-terminal"><strong>Fundamentals unavailable</strong><span>No permitted real fundamentals provider is currently configured.</span></section>)}
      {activeTab === 'Technicals' && (
        <section className="terminal-panel">
          <div className="panel-heading compact-heading"><div><span className="panel-kicker">INDICATOR FRAMEWORK</span><h2>Technical Analysis</h2></div><span className="demo-tag">{profile.dataSource === 'DEMO' ? 'DEMO DATA' : `${quote.status} OHLCV`}</span></div>
          <div className="advanced-metrics">
            {[
              ['RSI', technicals.rsi === null ? 'N/A — insufficient history' : technicals.rsi.toFixed(1), 'RSI'],
              ['MACD', technicals.macd === null ? 'N/A — insufficient history' : technicals.macd.toFixed(2), 'MACD'],
              ['SMA 20', technicals.sma20 === null ? 'N/A — insufficient history' : `₹${technicals.sma20.toFixed(2)}`, null],
              ['SMA 50', technicals.sma50 === null ? 'N/A — insufficient history' : `₹${technicals.sma50.toFixed(2)}`, null],
              ['SMA 200', technicals.sma200 === null ? 'N/A — insufficient history' : `₹${technicals.sma200.toFixed(2)}`, null],
              ['EMA 20', technicals.ema20 === null ? 'N/A — insufficient history' : `₹${technicals.ema20.toFixed(2)}`, null],
              ['EMA 50', technicals.ema50 === null ? 'N/A — insufficient history' : `₹${technicals.ema50.toFixed(2)}`, null],
              ['MACD Signal', technicals.macdSignal === null ? 'N/A — insufficient history' : technicals.macdSignal.toFixed(2), 'MACD'],
              ['Bollinger Upper', technicals.bollingerUpper === null ? 'N/A — insufficient history' : `₹${technicals.bollingerUpper.toFixed(2)}`, null],
              ['Bollinger Lower', technicals.bollingerLower === null ? 'N/A — insufficient history' : `₹${technicals.bollingerLower.toFixed(2)}`, null],
              ['ATR', technicals.atr === null ? 'N/A — insufficient history' : `₹${technicals.atr.toFixed(2)}`, null],
              ['1 Month Return', technicals.return1m === null ? 'N/A — insufficient history' : `${technicals.return1m.toFixed(2)}%`, null],
              ['3 Month Return', technicals.return3m === null ? 'N/A — insufficient history' : `${technicals.return3m.toFixed(2)}%`, null],
              ['6 Month Return', technicals.return6m === null ? 'N/A — insufficient history' : `${technicals.return6m.toFixed(2)}%`, null],
              ['1 Year Return', technicals.return1y === null ? 'N/A — insufficient history' : `${technicals.return1y.toFixed(2)}%`, null],
            ].map(([label, value, key]) => <div className="advanced-metric" key={String(label)}>{key ? <MetricTooltip label={String(label)} explanation={explanations[String(key)]} /> : <span>{label}</span>}<strong>{value}</strong></div>)}
          </div>
          {mode === 'advanced' && <p className="rule-note">Rules shown in demo: RSI below 30 is oversold; RSI above 70 is overbought. These are mechanical labels, not investment recommendations.</p>}
        </section>
      )}
      {activeTab === 'News' && (
        <section className="terminal-panel">
          {newsLoading ? (
            <div className="empty-terminal"><strong>Loading verified news</strong><span>Checking permitted configured feeds.</span></div>
          ) : newsItems.length ? (
            <div className="news-card-list">
              {newsItems.map((item) => (
                <article className="news-card" key={`${item.articleUrl}-${item.headline}`}>
                  <div className="news-card-meta"><span>{item.source}</span><span>{item.publicationAt ? new Date(item.publicationAt).toLocaleString('en-IN') : 'Publication time unavailable'}</span></div>
                  <h3>{item.headline}</h3>
                  {item.summary && <p>{item.summary}</p>}
                  <div className="news-card-tags"><span>{item.categories.join(' · ')}</span><span>{item.sentiment} · {Math.round(item.sentimentConfidence * 100)}% confidence</span></div>
                  <a className="btn" href={item.articleUrl} target="_blank" rel="noopener noreferrer">View original source</a>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-terminal"><strong>No verified company news</strong><span>{newsLimitation}</span></div>
          )}
        </section>
      )}
      {activeTab === 'Announcements' && (
        <section className="terminal-panel">
          <div className="empty-terminal"><strong>No verified corporate announcements</strong><span>Official NSE/BSE or company-disclosure data is not configured for this instrument.</span></div>
        </section>
      )}
      {activeTab === 'Projects & Orders' && (
        <section className="terminal-panel">
          <div className="empty-terminal"><strong>No verified project or order disclosures</strong><span>Contract information is shown only when supported by an official source document.</span></div>
        </section>
      )}
      {activeTab === 'Corporate Actions' && (
        <section className="terminal-panel">
          <div className="empty-terminal"><strong>No verified corporate actions</strong><span>Dividends, splits and buybacks will appear only from an authenticated permitted provider.</span></div>
        </section>
      )}
      {activeTab === 'Risk Analysis' && (
        <section className="terminal-panel">
          <div className="panel-heading compact-heading"><div><span className="panel-kicker">RISK FRAMEWORK</span><h2>Verified risk metrics</h2></div></div>
          <div className="advanced-metrics">
            {[
              ['Historical volatility', technicals.volatility ?? 'N/A — insufficient history'],
              ['1 year return', technicals.return1y === null ? 'N/A — insufficient history' : `${technicals.return1y.toFixed(2)}%`],
              ['Maximum drawdown', 'Unavailable — source provider not configured'],
              ['CAGR', 'Unavailable — source provider not configured'],
              ['ATR', technicals.atr === null ? 'N/A — insufficient history' : `₹${technicals.atr.toFixed(2)}`],
            ].map(([label, value]) => <div className="advanced-metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}
          </div>
        </section>
      )}
      {activeTab === 'Peers' && (
        <section className="terminal-panel">
          <div className="panel-heading compact-heading"><div><span className="panel-kicker">PEER FRAMEWORK</span><h2>Peer comparison</h2></div></div>
          <p className="muted">Peer comparison will use standardized provider data in a later phase. No ranking or guaranteed outcome is implied.</p>
        </section>
      )}
    </div>
  )
}
