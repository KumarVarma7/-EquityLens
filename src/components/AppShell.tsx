'use client'

import Link from 'next/link'
import {AccountMenu} from './AuthGate'
import {StockSearch} from './StockSearch'
import { usePathname } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import {
  Bars3Icon,
  BellIcon,
  ChartBarIcon,
  CircleStackIcon,
  Cog6ToothIcon,
  HomeIcon,
  MagnifyingGlassIcon,
  PresentationChartLineIcon,
  Squares2X2Icon,
  StarIcon,
  TableCellsIcon,
  UserCircleIcon,
  WrenchScrewdriverIcon,
} from '@heroicons/react/24/outline'
import { ThemeSelector } from './ThemeSelector'

const navItems = [
  ['Overview', '/dashboard', HomeIcon],
  ['Nifty 50', '/nifty50', ChartBarIcon],
  ['Stocks', '/stocks/RELIANCE', PresentationChartLineIcon],
  ['Discover / ETFs', '/discover', ChartBarIcon],
  ['Screener', '/screener', TableCellsIcon],
  ['Compare', '/compare', Squares2X2Icon],
  ['Market News', '/market-news', PresentationChartLineIcon],
  ['Announcements', '/announcements', PresentationChartLineIcon],
  ['Projects & Orders', '/projects', PresentationChartLineIcon],
  ['Earnings', '/earnings', ChartBarIcon],
  ['Calendar', '/calendar', ChartBarIcon],
  ['Portfolio', '/portfolio', CircleStackIcon],
  ['Watchlist', '/watchlist', StarIcon],
  ['Notifications', '/notifications', BellIcon],
  ['Research', '/research', PresentationChartLineIcon],
  ['Financial Tools', '/tools', WrenchScrewdriverIcon],
  ['Settings', '/settings', Cog6ToothIcon],
] as const

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mode, setMode] = useState<'simple' | 'advanced'>('simple')

  useEffect(() => {
    const saved = window.localStorage.getItem('equitylens-view-mode')
    if (saved === 'simple' || saved === 'advanced') setMode(saved)
  }, [])

  function setViewMode(nextMode: 'simple' | 'advanced') {
    setMode(nextMode)
    window.localStorage.setItem('equitylens-view-mode', nextMode)
    window.dispatchEvent(new CustomEvent('equitylens-view-mode', { detail: nextMode }))
  }

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Link href="/" aria-label="EquityLens home" className="terminal-brand">
            <span className="brand-mark">EL</span>
            <span className="brand-word">Equity<span>Lens</span></span>
          </Link>
          <button className="icon-button collapse-button" type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <Bars3Icon />
          </button>
        </div>
        <nav className="sidebar-nav" aria-label="Primary navigation">
          {navItems.map(([label, href, Icon]) => {
            const active = pathname === href || (href === '/stocks/RELIANCE' && pathname.startsWith('/stocks'))
            return (
              <Link className={active ? 'sidebar-link active' : 'sidebar-link'} href={href} key={label} title={collapsed ? label : undefined} aria-label={label}>
                <Icon />
                <span>{label}</span>
              </Link>
            )
          })}
        </nav>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <StockSearch compact />
          <div className="topbar-actions">
            <ThemeSelector />
            <div className="view-toggle" aria-label="View mode">
              <button type="button" className={mode === 'simple' ? 'active' : ''} onClick={() => setViewMode('simple')}>Simple</button>
              <button type="button" className={mode === 'advanced' ? 'active' : ''} onClick={() => setViewMode('advanced')}>Advanced</button>
            </div>
            <span className="market-status"><span /> Market status varies</span>

            <AccountMenu />
          </div>
        </header>
        <main className="workspace-main">{children}</main>
      </div>
    </div>
  )
}
