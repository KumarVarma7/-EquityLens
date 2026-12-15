'use client'
import { FormEvent, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { StockQuote } from '@/services/marketData/types'
import { normalizeSymbol } from '@/services/marketData/symbol'
import { useCallback } from 'react'

export function StockSearch({ compact = false }: { compact?: boolean }) {
  const router = useRouter()
  const [symbol, setSymbol] = useState('')
  const [suggestions, setSuggestions] = useState<StockQuote[]>([])
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  useEffect(() => {
    if (!symbol.trim()) {
      setSuggestions([])
      return
    }
    let active = true
    const timeout = window.setTimeout(() => {
      fetch(`/api/market/search?q=${encodeURIComponent(symbol)}`)
        .then((response) => response.ok ? response.json() : { results: [] })
        .then((payload) => {
          if (active) setSuggestions((payload.results ?? []).slice(0, 8))
        })
        .catch(() => { if (active) setSuggestions([]) })
    }, 280)
    return () => { active = false; window.clearTimeout(timeout) }
  }, [symbol])

  const navigateTo = useCallback((item: StockQuote) => {
    setSymbol(item.symbol)
    setOpen(false)
    try {
      const saved = JSON.parse(window.localStorage.getItem('equitylens-recent-searches') || '[]') as string[]
      const next = [item.symbol, ...saved.filter((value) => value !== item.symbol)].slice(0, 8)
      window.localStorage.setItem('equitylens-recent-searches', JSON.stringify(next))
    } catch {}
    router.push(`/stocks/${encodeURIComponent(item.symbol)}`)
  }, [router])

  function analyze(event: FormEvent) {
    event.preventDefault()
    const normalized = normalizeSymbol(symbol)
    if (normalized) {
      setOpen(false)
      const selected = activeIndex >= 0 ? suggestions[activeIndex] : suggestions.find(item => item.symbol === normalized)
      navigateTo(selected ?? { symbol: normalized } as StockQuote)
    }
  }

  return (
    <form className={compact ? 'search compact' : 'search'} onSubmit={analyze}>
      <div className="search-field">
        <input
          aria-label="Stock symbol"
          value={symbol}
          onChange={(event) => { setSymbol(event.target.value.toUpperCase()); setSuggestions([]); setActiveIndex(-1); setOpen(true) }}
          onFocus={() => setOpen(true)}
          placeholder="Search NSE stocks or ETFs..."
          autoComplete="off"
          role="combobox"
          aria-expanded={open && suggestions.length > 0}
          aria-controls="equitylens-stock-suggestions"
          aria-activedescendant={activeIndex >= 0 ? `equitylens-result-${activeIndex}` : undefined}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              setActiveIndex((index) => Math.min(index + 1, suggestions.length - 1))
            } else if (event.key === 'ArrowUp') {
              event.preventDefault()
              setActiveIndex((index) => Math.max(index - 1, 0))
            } else if (event.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
              event.preventDefault()
              navigateTo(suggestions[activeIndex])
            } else if (event.key === 'Escape') {
              setOpen(false)
            }
          }}
        />
        {open && suggestions.length > 0 && (
          <div className="suggestions" id="equitylens-stock-suggestions" role="listbox">
            {suggestions.map((item, index) => (
              <button type="button" id={`equitylens-result-${index}`} role="option" aria-selected={index === activeIndex} key={item.symbol} onClick={() => navigateTo(item)}>
                <strong>{item.symbol}</strong>
                <span>{item.companyName}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <button className="btn primary" type="submit">Analyze <span aria-hidden="true">→</span></button>
    </form>
  )
}
