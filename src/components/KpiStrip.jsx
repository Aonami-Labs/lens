import React from 'react'
import { I } from '../icons.jsx'
import { formatINR } from '../format.js'

function Kpi({ icon: IconNode, label, children, sub, scoreCard }) {
  return (
    <div className={`kpi ${scoreCard ? 'is-score' : ''}`}>
      <span className="label"><IconNode size={13} /> {label}</span>
      <span className="num">{children}</span>
      {sub && <span className="sub">{sub}</span>}
    </div>
  )
}

const rupee = (n) => {
  const s = formatINR(n)
  if (s === '—' || s === '∞') return <>{s}</>
  const [cur, ...rest] = s.split(' ')
  return <><span className="cur">{cur}</span>{rest.join(' ')}</>
}

export function KpiStrip({ analysis }) {
  const { income, obligations, ratios, score } = analysis
  return (
    <div className="kpi-strip">
      <Kpi icon={I.Coins} label="Avg monthly income" sub={`${income.regularity} · ${income.incomeMonths}/${analysis.period.months} mo`}>
        {rupee(income.estMonthlyIncome)}
      </Kpi>
      <Kpi icon={I.Card} label="Monthly obligations" sub={`FOIR ${ratios.foirPct}`}>
        {rupee(obligations.monthlyObligations)}
      </Kpi>
      <Kpi icon={I.TrendingUp} label="Monthly surplus" sub={`savings rate ${ratios.savingsRatePct}`}>
        {rupee(ratios.monthlySurplus)}
      </Kpi>
      <Kpi icon={I.Gauge} label="Cashflow score" scoreCard sub={`band ${score.band.letter} · ${score.band.label}`}>
        {score.score}<span className="cur" style={{ marginLeft: 4 }}>/100</span>
      </Kpi>
    </div>
  )
}
