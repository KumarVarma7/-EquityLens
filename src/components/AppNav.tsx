'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  ['Market', '/dashboard'],
  ['Stocks', '/stocks/RELIANCE'],
  ['Screener', '/screener'],
  ['Compare', '/compare'],
  ['Portfolio', '/portfolio'],
]

export function AppNav() {
  const pathname = usePathname()
  return (
    <nav className="nav">
      <Link className="brand" href="/">Equity<span>Lens</span></Link>
      <div className="navlinks">
        {links.map(([label, href]) => (
          <Link className={pathname === href ? 'active' : ''} href={href} key={label}>{label}</Link>
        ))}
      </div>
      <div className="actions">
        <Link className="btn" href="/watchlist">Watchlist</Link>
        <Link className="btn primary" href="/dashboard">Open Dashboard</Link>
      </div>
    </nav>
  )
}
