import React from 'react'

export function ScoreCard({ score }) {
  const { band, components } = score
  return (
    <div className="card score-card">
      <div className="card-head">
        <div className="ch-titles">
          <span className="eyebrow">Cashflow verdict</span>
          <span className="h-card">Transparent score</span>
        </div>
      </div>

      <div className="sc-top">
        <div className="score-big">
          <span className="sb-num">{score.score}</span>
          <span className="sb-of">/ 100</span>
        </div>
        <span className={`band-chip band-${band.tone}`}>
          <span className="bc-letter">{band.letter}</span> {band.label}
        </span>
      </div>

      <div className="score-components">
        {components.map((c) => {
          const pct = c.weight ? Math.round((c.earned / c.weight) * 100) : 0
          return (
            <div className="sccomp" key={c.label}>
              <span className="scc-label">{c.label}</span>
              <span className="scc-bar"><span className="scc-fill" style={{ width: `${pct}%` }} /></span>
              <span className="scc-val">{c.earned} / {c.weight}</span>
            </div>
          )
        })}
      </div>

      <p className="score-foot">
        Computed locally from the transactions below — published weights, no black box.
        <br /><strong>Trust nothing. Verify everything.</strong>
      </p>
    </div>
  )
}
