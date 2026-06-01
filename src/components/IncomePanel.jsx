import React from 'react'
import { formatINR } from '../format.js'

const regChip = (r) => (r === 'stable' ? 'chip-success' : r === 'irregular' ? 'chip-warning' : 'chip-error')

export function IncomePanel({ analysis }) {
  const { income, period } = analysis
  const cur = formatINR(income.estMonthlyIncome).split(' ')[0]
  const amt = formatINR(income.estMonthlyIncome).split(' ').slice(1).join(' ')

  return (
    <div className="card">
      <div className="card-head">
        <div className="ch-titles">
          <span className="eyebrow">Income</span>
          <span className="h-card">Detected income</span>
        </div>
        <span className={`chip ${regChip(income.regularity)}`}>{income.regularity}</span>
      </div>

      <div className="panel-headline">
        <span className="ph-num"><span className="cur">{cur}</span> {amt}</span>
        <span className="muted" style={{ fontSize: 12 }}>est / month</span>
      </div>
      <div className="panel-sub">
        income in {income.incomeMonths}/{period.months} months · CV {income.cv}
      </div>

      {income.detected.length ? (
        <table className="mini-tbl">
          <thead>
            <tr><th>Source</th><th className="right">Median</th><th className="right">Months</th><th className="right">Txns</th></tr>
          </thead>
          <tbody>
            {income.detected.map((d, i) => (
              <tr key={i}>
                <td>
                  <div className="lbl">{d.label}</div>
                  <div className="narr">{d.sampleNarration}</div>
                </td>
                <td className="right num-col">{formatINR(d.medianAmount)}</td>
                <td className="right num-col">{d.months}</td>
                <td className="right num-col">{d.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted" style={{ fontSize: 12.5 }}>No recurring income detected at a stable amount.</p>
      )}

      {income.otherCredits.length > 0 && (
        <div className="panel-sub" style={{ marginTop: 14, marginBottom: 0 }}>
          + {income.otherCredits.length} other credit{income.otherCredits.length > 1 ? 's' : ''} (interest / refunds / transfers-in), excluded from income.
        </div>
      )}
    </div>
  )
}
