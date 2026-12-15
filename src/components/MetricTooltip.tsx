'use client'

import { InformationCircleIcon } from '@heroicons/react/20/solid'

export function MetricTooltip({ label, explanation }: { label: string; explanation: string }) {
  return (
    <span className="metric-tooltip">
      <span>{label}</span>
      <button type="button" aria-label={`Explain ${label}`} className="metric-info">
        <InformationCircleIcon />
      </button>
      <span className="tooltip-popover" role="tooltip">{explanation}</span>
    </span>
  )
}
