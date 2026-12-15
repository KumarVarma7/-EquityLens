import Link from 'next/link'
import { AppNav } from '@/components/AppNav'

export default function NotFound() {
  return (
    <main className="shell">
      <AppNav />
      <section className="card empty-state">
        <div>
          <span className="eyebrow">INVALID SYMBOL</span>
          <h1>Stock not found</h1>
          <p className="muted">Try NALCO, CUPID, TATASTEEL, HCC, SANDUMA or SUZLON.</p>
          <Link className="btn primary" href="/">Search stocks</Link>
        </div>
      </section>
    </main>
  )
}
