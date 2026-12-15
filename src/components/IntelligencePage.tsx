import { AppShell } from './AppShell'

export function IntelligencePage({
  eyebrow,
  title,
  description,
  providerStatus,
}: {
  eyebrow: string
  title: string
  description: string
  providerStatus: string
}) {
  return (
    <AppShell>
      <div className="dashboard-heading">
        <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1></div>
      </div>
      <section className="terminal-panel intelligence-page-empty">
        <span className="provider-status">{providerStatus}</span>
        <strong>No verified records are available</strong>
        <p>{description}</p>
        <p className="muted">This section will not display fabricated headlines, announcements, projects or event dates.</p>
      </section>
    </AppShell>
  )
}
