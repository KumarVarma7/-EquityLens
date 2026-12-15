'use client'

import { useEffect, useState } from 'react'
import { AppShell } from '@/components/AppShell'

type Article = { headline: string; articleUrl: string; source: string; publicationAt: string | null; categories: string[]; sentiment: string; sentimentConfidence: number; summary: string }

export default function MarketNewsPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [limitation, setLimitation] = useState('Checking permitted RSS configuration.')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetch('/api/news?pageSize=30', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('News unavailable')))
      .then((payload) => {
        if (!active) return
        setArticles(Array.isArray(payload.articles) ? payload.articles : [])
        setLimitation(payload.limitation ?? '')
      })
      .catch(() => { if (active) setLimitation('News provider request failed. No records are displayed.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <AppShell>
      <div className="dashboard-heading"><div><span className="eyebrow">MARKET INTELLIGENCE</span><h1>Market News</h1></div></div>
      <section className="terminal-panel">
        {loading ? <div className="empty-terminal"><strong>Loading news</strong><span>Checking permitted configured feeds.</span></div> :
          articles.length ? <div className="news-card-list">{articles.map((item) => (
            <article className="news-card" key={`${item.articleUrl}-${item.headline}`}>
              <div className="news-card-meta"><span>{item.source}</span><span>{item.publicationAt ? new Date(item.publicationAt).toLocaleString('en-IN') : 'Publication time unavailable'}</span></div>
              <h3>{item.headline}</h3>
              {item.summary && <p>{item.summary}</p>}
              <div className="news-card-tags"><span>{item.categories.join(' · ')}</span><span>{item.sentiment} · {Math.round(item.sentimentConfidence * 100)}% confidence</span></div>
              <a className="btn" href={item.articleUrl} target="_blank" rel="noopener noreferrer">View original source</a>
            </article>
          ))}</div> :
          <div className="empty-terminal"><strong>No verified news articles</strong><span>{limitation}</span></div>}
      </section>
    </AppShell>
  )
}
