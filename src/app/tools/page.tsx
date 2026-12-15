import { AppShell } from '@/components/AppShell'
import { PositionTools } from '@/components/PositionTools'

export default function ToolsPage() {
  return (
    <AppShell>
      <div className="dashboard-heading"><div><span className="page-greeting">FINANCIAL CALCULATORS</span><h1>Position tools</h1></div><span className="demo-tag">EDUCATIONAL TOOL</span></div>
      <PositionTools currentPrice={436.2} />
      <div className="footer">Calculations are mathematical illustrations, not investment advice.</div>
    </AppShell>
  )
}
