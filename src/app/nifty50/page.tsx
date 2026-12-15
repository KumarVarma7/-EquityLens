'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { AppShell } from '@/components/AppShell'
import type { StockQuote } from '@/services/marketData/types'
import type { Nifty50Instrument } from '@/data/nifty50'

type Constituent = { instrument: Nifty50Instrument; quote: StockQuote | null }

export default function Nifty50Page() {
  const [rows, setRows] = useState<Constituent[]>([])
  const [lastVerified, setLastVerified] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [sector, setSector] = useState('All')
  const [sort, setSort] = useState('Symbol')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/nifty50', { cache: 'no-store' })
      if (!response.ok) throw new Error('Nifty 50 data unavailable')
      const payload = await response.json() as { constituents: Constituent[]; lastVerified: string }
      setRows(payload.constituents)
      setLastVerified(payload.lastVerified)
    } catch {
      setError('Nifty 50 quotes could not be retrieved. The verified constituent directory remains available below.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const sectors = useMemo(() => ['All', ...Array.from(new Set(rows.map((row) => row.instrument.sector))).sort()], [rows])
  const filtered = useMemo(() => rows.filter((row) =>
    (sector === 'All' || row.instrument.sector === sector) &&
    `${row.instrument.name} ${row.instrument.symbol}`.toLowerCase().includes(query.toLowerCase())
  ).sort((a, b) => {
    if (sort === 'Gainers') return (b.quote?.changePercent ?? -Infinity) - (a.quote?.changePercent ?? -Infinity)
    if (sort === 'Losers') return (a.quote?.changePercent ?? Infinity) - (b.quote?.changePercent ?? Infinity)
    if (sort === 'Price') return (b.quote?.price ?? -Infinity) - (a.quote?.price ?? -Infinity)
    return a.instrument.symbol.localeCompare(b.instrument.symbol)
  }), [rows, sector, query, sort])

  const available = rows.filter((row) => row.quote?.price !== null && row.quote?.price !== undefined)
  const changes = available.filter((row) => row.quote?.changePercent !== null && row.quote?.changePercent !== undefined)
  const advancing = changes.filter((row) => (row.quote?.changePercent ?? 0) > 0).length
  const declining = changes.filter((row) => (row.quote?.changePercent ?? 0) < 0).length
  const unchanged = changes.filter((row) => (row.quote?.changePercent ?? 0) === 0).length
  const unavailable = rows.length - changes.length

  function exportCsv() {
    const header = ['Company','Ticker','Sector','Industry','Price','Daily Change','Source','ISIN']
    const body = filtered.map((row) => [
      row.instrument.name,
      row.instrument.symbol,
      row.instrument.sector,
      row.instrument.industry,
      row.quote?.price?.toString() ?? '',
      row.quote?.changePercent?.toString() ?? '',
      row.quote?.source ?? 'Unavailable',
      row.instrument.isin,
    ])
    const csv = [header, ...body].map((line) => line.map((value) => `"${String(value).replaceAll('"','""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'nifty-50.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <AppShell>
      <div className="dashboard-heading">
        <div><span className="eyebrow">MARKET INTELLIGENCE · NIFTY 50</span><h1>Nifty 50 directory</h1></div>
        <button className="btn primary" type="button" onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Refresh quotes'}</button>
      </div>
      <p className="phase-note">Constituent directory source: NSE Indices. Last verified: {lastVerified || '2026-12-15'}. Index weights and fundaments are not shown unless provider-reported.</p>
      {error && <p role="alert" className="phase-note">{error}</p>}
      <div className="index-grid">
        {[
          ['Available quotes', available.length],
          ['Advancing', advancing],
          ['Declining', declining],
          ['Unchanged', unchanged],
          ['Unavailable', unavailable],
        ].map(([label, value]) => <section className="terminal-panel index-card" key={label}><div><span>{label}</span><strong>{value}</strong></div></section>)}
      </div>
      <section className="terminal-panel phase-panel">
        <div className="phase-form">
          <label>Search<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Company or ticker" /></label>
          <label>Sector<select value={sector} onChange={(event) => setSector(event.target.value)}>{sectors.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Sort<select value={sort} onChange={(event) => setSort(event.target.value)}>{['Symbol','Gainers','Losers','Price'].map((item) => <option key={item}>{item}</option>)}</select></label>
          <button className="btn" type="button" onClick={exportCsv}>Export CSV</button>
        </div>
        <div className="nifty-heatmap" aria-label="Nifty 50 heatmap">
          {filtered.map((row) => {
            const change = row.quote?.changePercent
            const color = change == null ? 'var(--aq-border)' : change >= 0 ? `rgba(88,214,162,${Math.min(0.75,0.18+Math.abs(change)/20)})` : `rgba(236,113,131,${Math.min(0.75,0.18+Math.abs(change)/20)})`
            return (
              <Link key={row.instrument.symbol} href={`/stocks/${row.instrument.symbol}`} className="nifty-heat-cell" style={{ background: color }} title={`${row.instrument.name} · ${change == null ? 'Unavailable' : `${change.toFixed(2)}%`}`}>
                <strong>{row.instrument.symbol}</strong>
                <span>{change == null ? 'Unavailable' : `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`}</span>
                <small>{row.quote?.price == null ? 'Price unavailable' : `₹${row.quote.price.toLocaleString('en-IN')}`}</small>
              </Link>
            )
          })}
        </div>
      </section>
      <section className="terminal-panel phase-table">
        <table>
          <thead><tr><th>Company</th><th>Ticker</th><th>Sector</th><th>Price</th><th>Daily change</th><th>Source</th></tr></thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.instrument.symbol}>
                <td><Link href={`/stocks/${row.instrument.symbol}`}>{row.instrument.name}</Link></td>
                <td>{row.instrument.symbol}</td>
                <td>{row.instrument.sector}</td>
                <td>{row.quote?.price == null ? 'Unavailable' : `₹${row.quote.price.toLocaleString('en-IN')}`}</td>
                <td className={row.quote?.changePercent == null ? '' : row.quote.changePercent >= 0 ? 'up' : 'down'}>{row.quote?.changePercent == null ? 'Unavailable' : `${row.quote.changePercent.toFixed(2)}%`}</td>
                <td>{row.quote?.source ?? 'Unavailable'} {row.quote?.asOf ? `· ${new Date(row.quote.asOf).toLocaleString('en-IN')}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </AppShell>
  )
}
