'use client'
import { useState } from 'react'
import type { Fundamentals } from '@/services/marketData/types'

const tabs = ['Quarterly', 'Annual']

export function Financials({ fundamentals, isDemo = false }: { fundamentals: Fundamentals; isDemo?: boolean }) {
  const [tab, setTab] = useState('Quarterly')
  const compact = (value: number) => `₹${(value / 10000000).toFixed(0)} Cr`
  return (
    <section className="card financials">
      <div className="panel-heading">
        <div><span className="eyebrow">{isDemo ? 'DEMO FUNDAMENTALS' : 'FUNDAMENTALS'}</span><h2>Financial dashboard</h2></div>
        <div className="periods">{tabs.map((item) => <button type="button" className={tab === item ? 'active' : ''} key={item} onClick={() => setTab(item)}>{item}</button>)}</div>
      </div>
      <div className="metric-grid fundamentals-grid">
        <div><span>Market Cap</span><strong>{compact(fundamentals.marketCap)}</strong></div>
        <div><span>P/E</span><strong>{fundamentals.pe.toFixed(1)}</strong></div>
        <div><span>P/B</span><strong>{fundamentals.pb.toFixed(1)}</strong></div>
        <div><span>EPS</span><strong>₹{fundamentals.eps.toFixed(2)}</strong></div>
        <div><span>ROE</span><strong>{fundamentals.roe.toFixed(1)}%</strong></div>
        <div><span>ROCE</span><strong>{fundamentals.roce.toFixed(1)}%</strong></div>
        <div><span>Debt / Equity</span><strong>{fundamentals.debtEquity.toFixed(2)}</strong></div>
        <div><span>Dividend Yield</span><strong>{fundamentals.dividendYield.toFixed(2)}%</strong></div>
        <div><span>Book Value</span><strong>₹{fundamentals.bookValue.toFixed(2)}</strong></div>
        <div><span>Operating Margin</span><strong>{fundamentals.operatingMargin.toFixed(1)}%</strong></div>
        <div><span>Net Profit Margin</span><strong>{fundamentals.netProfitMargin.toFixed(1)}%</strong></div>
        <div><span>Revenue Growth</span><strong className="up">+{fundamentals.revenueGrowth.toFixed(1)}%</strong></div>
      </div>
      <div className="statement-tabs">
        <button className="active" type="button">Income Statement</button>
        <button type="button">Balance Sheet</button>
        <button type="button">Cash Flow</button>
      </div>
      <div className="statement-grid">
        <div><span>Revenue</span><strong>₹{(18.6 + fundamentals.revenueGrowth).toFixed(1)}k Cr</strong></div>
        <div><span>Operating Profit</span><strong>₹{(fundamentals.operatingMargin * 42).toFixed(0)} Cr</strong></div>
        <div><span>EBITDA</span><strong>₹{(fundamentals.operatingMargin * 51).toFixed(0)} Cr</strong></div>
        <div><span>Net Profit</span><strong>₹{(fundamentals.netProfitMargin * 48).toFixed(0)} Cr</strong></div>
        <div><span>EPS Growth</span><strong className="up">+{fundamentals.epsGrowth.toFixed(1)}%</strong></div>
        <div><span>Profit Growth</span><strong className="up">+{fundamentals.profitGrowth.toFixed(1)}%</strong></div>
      </div>
    </section>
  )
}
