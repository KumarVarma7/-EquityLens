'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { AppShell } from '@/components/AppShell'
import { ResponsiveContainer, AreaChart, Area, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts'
import type { StockQuote } from '@/services/marketData/types'
import type { Nifty50Instrument } from '@/data/nifty50'

type IndexPoint = { date: string; open: number; high: number; low: number; close: number; volume: number | null }
type MarketIndex = { id: string; name: string; providerSymbol: string; provider: string; price: number | null; change: number | null; changePercent: number | null; previousClose: number | null; open: number | null; dayHigh: number | null; dayLow: number | null; marketState: string | null; asOf: string | null; history: IndexPoint[] }
type Constituent = { instrument: Nifty50Instrument; quote: StockQuote | null }

const money = (value: number | null) => value == null ? 'Unavailable' : value.toLocaleString('en-IN', { maximumFractionDigits: 2 })

export default function DashboardPage() {
  const [indices, setIndices] = useState<MarketIndex[]>([])
  const [constituents, setConstituents] = useState<Constituent[]>([])
  const [selectedIndex, setSelectedIndex] = useState('NIFTY50')
  const [range, setRange] = useState('1M')
  const [chartMode, setChartMode] = useState<'Line' | 'Area'>('Area')
  const [sector, setSector] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function refresh() {
    setLoading(true)
    setError('')
    try {
      const [indexResponse, niftyResponse] = await Promise.all([
        fetch(`/api/market/indices?range=${range}`, { cache: 'no-store' }),
        fetch('/api/nifty50', { cache: 'no-store' }),
      ])
      if (!indexResponse.ok) throw new Error('Index data unavailable')
      if (!niftyResponse.ok) throw new Error('Nifty constituent data unavailable')
      const indexPayload = await indexResponse.json() as { indices: Array<MarketIndex | null> }
      const niftyPayload = await niftyResponse.json() as { constituents: Constituent[] }
      setIndices(indexPayload.indices.filter((item): item is MarketIndex => item !== null))
      setConstituents(niftyPayload.constituents)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Market data unavailable')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void refresh() }, [range])

  const selected = indices.find((item) => item.id === selectedIndex) ?? indices[0]
  const sectors = useMemo(() => ['All', ...Array.from(new Set(constituents.map((row) => row.instrument.sector))).sort()], [constituents])
  const sectorRows = useMemo(() => {
    const groups = new Map<string, Constituent[]>()
    constituents.forEach((row) => {
      groups.set(row.instrument.sector, [...(groups.get(row.instrument.sector) ?? []), row])
    })
    return Array.from(groups.entries()).map(([name, rows]) => {
      const withChange = rows.filter((row) => row.quote?.changePercent != null)
      const average = withChange.length
        ? withChange.reduce((sum, row) => sum + (row.quote?.changePercent ?? 0), 0) / withChange.length
        : null
      return {
        name,
        average,
        advancing: withChange.filter((row) => (row.quote?.changePercent ?? 0) > 0).length,
        declining: withChange.filter((row) => (row.quote?.changePercent ?? 0) < 0).length,
        unavailable: rows.length - withChange.length,
      }
    }).sort((a, b) => (b.average ?? -Infinity) - (a.average ?? -Infinity))
  }, [constituents])
  const filteredSectorRows = sector === 'All' ? sectorRows : sectorRows.filter((item) => item.name === sector)

  const changeKnown = constituents.filter((row) => row.quote?.changePercent != null)
  const advancing = changeKnown.filter((row) => (row.quote?.changePercent ?? 0) > 0).length
  const declining = changeKnown.filter((row) => (row.quote?.changePercent ?? 0) < 0).length
  const unchanged = changeKnown.filter((row) => (row.quote?.changePercent ?? 0) === 0).length
  const unavailable = constituents.length - changeKnown.length
  const breadth = [
    { name: 'Advancing', value: advancing, color: '#58d6a2' },
    { name: 'Declining', value: declining, color: '#ec7183' },
    { name: 'Unchanged', value: unchanged, color: '#94a3b8' },
    { name: 'Unavailable', value: unavailable, color: '#334155' },
  ]
  const movers = useMemo(() => [...constituents].filter((row) => row.quote?.changePercent != null).sort((a, b) => (b.quote?.changePercent ?? 0) - (a.quote?.changePercent ?? 0)), [constituents])
  const gainers = movers.slice(0, 5)
  const losers = [...movers].reverse().slice(0, 5)

  const chartData = selected?.history.map((point) => ({ date: new Date(point.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), close: point.close, volume: point.volume })) ?? []

  return (
    <AppShell>
      <div className="dashboard-heading command-heading">
        <div><span className="eyebrow">MARKET COMMAND CENTRE</span><h1>Indian Market Overview</h1></div>
        <div className="command-actions">
          <select aria-label="Sector filter" value={sector} onChange={(event) => setSector(event.target.value)}>
            {sectors.map((item) => <option key={item}>{item}</option>)}
          </select>
          <button className="btn primary" type="button" onClick={refresh} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>
        </div>
      </div>
      {error && <p className="phase-note" role="alert">{error}</p>}
      <section className="market-index-grid" aria-label="Market indices">
        {indices.map((index) => (
          <button type="button" key={index.id} className={selectedIndex === index.id ? 'market-index-card active' : 'market-index-card'} onClick={() => setSelectedIndex(index.id)}>
            <span className="market-index-name">{index.name}</span>
            <strong>{index.price == null ? 'Unavailable' : money(index.price)}</strong>
            <span className={index.changePercent == null ? 'muted' : index.changePercent >= 0 ? 'up' : 'down'}>
              {index.changePercent == null ? 'Change unavailable' : `${index.changePercent >= 0 ? '+' : ''}${index.changePercent.toFixed(2)}%`}
            </span>
            <small title={`${index.provider}${index.asOf ? ` · ${new Date(index.asOf).toLocaleString('en-IN')}` : ''}`}>
              {index.asOf ? `Updated ${new Date(index.asOf).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : 'Time unavailable'}
            </small>
          </button>
        ))}
      </section>

      {indices.length === 0 && <section className="terminal-panel empty-terminal"><strong>Index quotes unavailable</strong><span>No permitted provider returned a supported index quote.</span></section>}

      {selected && (
        <section className="terminal-panel command-chart">
          <div className="panel-heading compact-heading">
            <div><span className="panel-kicker">SELECTED INDEX</span><h2>{selected.name}</h2></div>
            <div className="chart-toolbar compact-toolbar">
              <div className="periods" role="group" aria-label="Chart period">
                {['1D','5D','1M','3M','6M','1Y'].map((item) => <button type="button" key={item} className={range === item ? 'active' : ''} onClick={() => setRange(item)}>{item}</button>)}
              </div>
              <div className="periods" role="group" aria-label="Chart mode">
                {(['Area','Line'] as const).map((item) => <button type="button" key={item} className={chartMode === item ? 'active' : ''} onClick={() => setChartMode(item)}>{item}</button>)}
              </div>
            </div>
          </div>
          <div className="command-chart-price">
            <strong>{selected.price == null ? 'Unavailable' : money(selected.price)}</strong>
            <span className={selected.changePercent == null ? '' : selected.changePercent >= 0 ? 'up' : 'down'}>{selected.changePercent == null ? 'Change unavailable' : `${selected.changePercent >= 0 ? '+' : ''}${selected.changePercent.toFixed(2)}%`}</span>
            <span>O {money(selected.open)} · H {money(selected.dayHigh)} · L {money(selected.dayLow)} · Prev {money(selected.previousClose)}</span>
          </div>
          <div className="command-chart-body">
            {chartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === 'Area' ? (
                  <AreaChart data={chartData}>
                    <defs><linearGradient id="commandArea" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#58d6a2" stopOpacity={0.38}/><stop offset="95%" stopColor="#58d6a2" stopOpacity={0}/></linearGradient></defs>
                    <CartesianGrid stroke="var(--aq-border)" vertical={false}/>
                    <XAxis dataKey="date" minTickGap={36} tick={{ fill: 'var(--aq-muted)', fontSize: 10 }}/>
                    <YAxis domain={['auto','auto']} tick={{ fill: 'var(--aq-muted)', fontSize: 10 }}/>
                    <Tooltip contentStyle={{ background: 'var(--aq-surface)', border: '1px solid var(--aq-border)', color: 'var(--aq-text)' }}/>
                    <Area type="monotone" dataKey="close" name="Index value" stroke="#58d6a2" fill="url(#commandArea)" strokeWidth={2}/>
                  </AreaChart>
                ) : (
                  <LineChart data={chartData}>
                    <CartesianGrid stroke="var(--aq-border)" vertical={false}/>
                    <XAxis dataKey="date" minTickGap={36} tick={{ fill: 'var(--aq-muted)', fontSize: 10 }}/>
                    <YAxis domain={['auto','auto']} tick={{ fill: 'var(--aq-muted)', fontSize: 10 }}/>
                    <Tooltip contentStyle={{ background: 'var(--aq-surface)', border: '1px solid var(--aq-border)', color: 'var(--aq-text)' }}/>
                    <Line type="monotone" dataKey="close" name="Index value" stroke="#58d6a2" dot={false} strokeWidth={2}/>
                  </LineChart>
                )}
              </ResponsiveContainer>
            ) : <div className="empty-terminal"><strong>Historical chart unavailable</strong><span>{selected.provider} did not return chart observations.</span></div>}
          </div>
        </section>
      )}

      <div className="command-main-grid">
        <section className="terminal-panel breadth-panel">
          <div className="panel-heading compact-heading"><div><span className="panel-kicker">NIFTY 50</span><h2>Market breadth</h2></div></div>
          <div className="breadth-content">
            <div className="breadth-donut">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={breadth} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={2}>
                    {breadth.map((item) => <Cell key={item.name} fill={item.color}/>)}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--aq-surface)', border: '1px solid var(--aq-border)', color: 'var(--aq-text)' }}/>
                </PieChart>
              </ResponsiveContainer>
              <div className="breadth-total"><strong>{constituents.length}</strong><span>constituents</span></div>
            </div>
            <div className="breadth-list">
              {breadth.map((item) => <div key={item.name}><span><i style={{ background: item.color }}/>{item.name}</span><strong>{item.value}</strong></div>)}
            </div>
          </div>
        </section>

        <section className="terminal-panel sector-panel">
          <div className="panel-heading compact-heading"><div><span className="panel-kicker">EQUAL-WEIGHT SECTOR VIEW</span><h2>Sector performance</h2></div></div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={filteredSectorRows} layout="vertical" margin={{ left: 12, right: 12 }}>
              <CartesianGrid stroke="var(--aq-border)" horizontal={false}/>
              <XAxis type="number" tick={{ fill: 'var(--aq-muted)', fontSize: 9 }} tickFormatter={(value) => `${value}%`}/>
              <YAxis type="category" dataKey="name" width={112} tick={{ fill: 'var(--aq-muted)', fontSize: 9 }}/>
              <Tooltip contentStyle={{ background: 'var(--aq-surface)', border: '1px solid var(--aq-border)', color: 'var(--aq-text)' }} formatter={(value) => [`${Number(value).toFixed(2)}%`, 'Equal-weight average']}/>
              <Bar dataKey="average" radius={[0,4,4,0]} fill="#58d6a2"/>
            </BarChart>
          </ResponsiveContainer>
          <p className="phase-note">Equal-weight average of constituent daily returns. Not an official NSE sector-index return.</p>
        </section>
      </div>

      <div className="command-main-grid">
        <section className="terminal-panel movers-panel">
          <div className="panel-heading compact-heading"><div><span className="panel-kicker">NIFTY 50</span><h2>Top gainers</h2></div><Link className="btn" href="/nifty50">View all</Link></div>
          <div className="phase-table"><table><thead><tr><th>Company</th><th>Price</th><th>Change</th></tr></thead><tbody>{gainers.map((row) => <tr key={row.instrument.symbol}><td><Link href={`/stocks/${row.instrument.symbol}`}>{row.instrument.symbol}</Link></td><td>{row.quote?.price == null ? 'Unavailable' : `₹${row.quote.price.toLocaleString('en-IN')}`}</td><td className="up">+{(row.quote?.changePercent ?? 0).toFixed(2)}%</td></tr>)}</tbody></table></div>
        </section>
        <section className="terminal-panel movers-panel">
          <div className="panel-heading compact-heading"><div><span className="panel-kicker">NIFTY 50</span><h2>Top losers</h2></div><Link className="btn" href="/nifty50">View all</Link></div>
          <div className="phase-table"><table><thead><tr><th>Company</th><th>Price</th><th>Change</th></tr></thead><tbody>{losers.map((row) => <tr key={row.instrument.symbol}><td><Link href={`/stocks/${row.instrument.symbol}`}>{row.instrument.symbol}</Link></td><td>{row.quote?.price == null ? 'Unavailable' : `₹${row.quote.price.toLocaleString('en-IN')}`}</td><td className="down">{(row.quote?.changePercent ?? 0).toFixed(2)}%</td></tr>)}</tbody></table></div>
        </section>
      </div>

      <div className="command-intelligence-grid">
        <Link className="terminal-panel intelligence-card" href="/nifty50"><span className="panel-kicker">MARKET NEWS</span><strong>Company developments</strong><p>No unverified headlines are shown.</p></Link>
        <Link className="terminal-panel intelligence-card" href="/nifty50"><span className="panel-kicker">ANNOUNCEMENTS</span><strong>Corporate disclosures</strong><p>Official disclosures will appear when a permitted source is configured.</p></Link>
        <Link className="terminal-panel intelligence-card" href="/watchlist"><span className="panel-kicker">WATCHLIST</span><strong>Watchlist developments</strong><p>Open the watchlist and portfolio workspace.</p></Link>
        <Link className="terminal-panel intelligence-card" href="/portfolio"><span className="panel-kicker">PORTFOLIO</span><strong>Portfolio developments</strong><p>Holdings and allocation context remain browser-local.</p></Link>
      </div>
    </AppShell>
  )
}
