import React from 'react'
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Cell,
} from 'recharts'
import { formatCompactINR, formatINR, formatMonth } from '../format.js'

const BLUE = '#0E32E8'
const MUTED = '#6B7280'
const LINE = '#C9CBD2'
const INK = '#090A0F'

function tip(value, name) {
  return [formatINR(value), name]
}

export function CashflowCharts({ analysis }) {
  const data = analysis.monthlyBreakdown.map((m) => ({
    month: formatMonth(m.month),
    inflow: m.inflow,
    outflow: m.outflow,
    endBalance: m.endBalance,
  }))

  return (
    <div className="card">
      <div className="card-head">
        <div className="ch-titles">
          <span className="eyebrow-muted">Cashflow</span>
          <span className="h-card">Monthly flow &amp; balance</span>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-box">
          <div className="cb-title">Inflow vs outflow</div>
          <div className="chart-legend">
            <span><span className="legend-sw" style={{ background: BLUE }} /> Inflow</span>
            <span><span className="legend-sw" style={{ background: MUTED }} /> Outflow</span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2}>
              <CartesianGrid stroke={LINE} strokeDasharray="2 4" vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={{ stroke: LINE }} />
              <YAxis tickFormatter={formatCompactINR} tickLine={false} axisLine={false} width={56} />
              <Tooltip formatter={tip} cursor={{ fill: 'rgba(14,50,232,0.06)' }} />
              <Bar dataKey="inflow" name="Inflow" fill={BLUE} radius={[3, 3, 0, 0]} maxBarSize={26} />
              <Bar dataKey="outflow" name="Outflow" fill={MUTED} radius={[3, 3, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-box">
          <div className="cb-title">End-of-month balance</div>
          <div className="chart-legend">
            <span><span className="legend-sw" style={{ background: BLUE }} /> Closing balance</span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={LINE} strokeDasharray="2 4" vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={{ stroke: LINE }} />
              <YAxis tickFormatter={formatCompactINR} tickLine={false} axisLine={false} width={56} />
              <Tooltip formatter={(v) => [formatINR(v), 'Balance']} cursor={{ stroke: LINE }} />
              <Line
                type="monotone" dataKey="endBalance" name="Balance"
                stroke={BLUE} strokeWidth={2}
                dot={{ r: 3, fill: BLUE, strokeWidth: 0 }}
                activeDot={{ r: 5, fill: BLUE, stroke: '#fff', strokeWidth: 2 }}
              >
                {data.map((d, i) => (
                  <Cell key={i} fill={d.endBalance < 0 ? '#DC2626' : BLUE} />
                ))}
              </Line>
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
