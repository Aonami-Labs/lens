import React from 'react'
import { formatINR } from '../format.js'

function foirChip(foir) {
  if (!isFinite(foir)) return 'chip-error'
  if (foir < 0.4) return 'chip-success'
  if (foir < 0.65) return 'chip-warning'
  return 'chip-error'
}

export function ObligationsPanel({ analysis }) {
  const { obligations, ratios } = analysis
  const cur = formatINR(obligations.monthlyObligations).split(' ')[0]
  const amt = formatINR(obligations.monthlyObligations).split(' ').slice(1).join(' ')

  return (
    <div className="card">
      <div className="card-head">
        <div className="ch-titles">
          <span className="eyebrow-muted">Obligations</span>
          <span className="h-card">Recurring debits</span>
        </div>
        <span className={`chip ${foirChip(ratios.foir)}`}>FOIR {ratios.foirPct}</span>
      </div>

      <div className="panel-headline">
        <span className="ph-num"><span className="cur">{cur}</span> {amt}</span>
        <span className="muted" style={{ fontSize: 12 }}>/ month</span>
      </div>
      <div className="panel-sub">
        of which loan EMIs: {formatINR(obligations.loanEmiTotal)} · discretionary ~{formatINR(obligations.discretionaryMonthly)}/mo
      </div>

      {obligations.detected.length ? (
        <table className="mini-tbl">
          <thead>
            <tr><th>Obligation</th><th className="right">Amount</th><th className="right">Months</th></tr>
          </thead>
          <tbody>
            {obligations.detected.map((d, i) => (
              <tr key={i}>
                <td>
                  <div className="lbl">
                    {d.label} {d.isLoan && <span className="cat cat-obligation" style={{ marginLeft: 4 }}>EMI</span>}
                  </div>
                  <div className="narr">{d.sampleNarration}</div>
                </td>
                <td className="right num-col">{formatINR(d.amount)}</td>
                <td className="right num-col">{d.months}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted" style={{ fontSize: 12.5 }}>No recurring obligations detected.</p>
      )}
    </div>
  )
}
