import React, { useMemo, useState } from 'react'
import { I } from '../icons.jsx'
import { analyze } from '../engine.js'
import { formatINR, formatDate } from '../format.js'
import { KpiStrip } from './KpiStrip.jsx'
import { ScoreCard } from './ScoreCard.jsx'
import { CashflowCharts } from './CashflowCharts.jsx'
import { IncomePanel } from './IncomePanel.jsx'
import { ObligationsPanel } from './ObligationsPanel.jsx'
import { FlagsPanel } from './FlagsPanel.jsx'
import { StatementTable } from './StatementTable.jsx'
import { AiReadCard } from './AiReadCard.jsx'

export function Dashboard({ accounts, onToast, onReset, provider, apiKey, model, onNeedKey }) {
  // default to the account with the most transactions
  const defaultIdx = useMemo(() => {
    let idx = 0
    let max = -1
    accounts.forEach((a, i) => { if (a.transactions.length > max) { max = a.transactions.length; idx = i } })
    return idx
  }, [accounts])
  const [sel, setSel] = useState(defaultIdx)

  const account = accounts[sel] || accounts[0]
  const analysis = useMemo(() => analyze(account), [account])
  const holder = account.profile.holders[0] || {}

  const period = `${formatDate(parseISO(analysis.period.startDate))} → ${formatDate(parseISO(analysis.period.endDate))}`

  const downloadJSON = () => {
    const out = buildExport(account, analysis)
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lens-analysis-${account.meta.maskedAccNumber || 'account'}.json`
    a.click()
    URL.revokeObjectURL(url)
    onToast({ kind: 'success', msg: `Analysis exported · score ${analysis.score.score} (${analysis.score.band.letter})` })
  }

  const copyNote = async () => {
    try {
      await navigator.clipboard.writeText(underwritingNote(account, analysis))
      onToast({ kind: 'success', msg: 'Underwriting note copied to clipboard' })
    } catch {
      onToast({ kind: 'error', msg: 'Clipboard blocked — could not copy note' })
    }
  }

  return (
    <div>
      <div className="dash-header">
        <div className="dash-id">
          <span className="di-name">{holder.name || 'Account holder'}</span>
          <div className="di-meta">
            <span>{account.meta.maskedAccNumber || '—'}</span>
            <span className="di-sep">·</span>
            <span>{account.summary.branch || 'Branch —'}</span>
            <span className="di-sep">·</span>
            <span className="chip chip-grey">{account.summary.type || account.meta.type || 'DEPOSIT'}</span>
            <span className="di-sep">·</span>
            <span>{account.summary.ifscCode || ''}</span>
            <span className="di-sep">·</span>
            <span>{period} · {analysis.period.months}mo</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-outline btn-sm" onClick={downloadJSON}><I.Download size={14} /> Analysis (JSON)</button>
          <button className="btn btn-outline btn-sm" onClick={copyNote}><I.Copy size={14} /> Copy note</button>
          <button className="btn btn-outline btn-sm" onClick={() => window.print()}><I.Doc size={14} /> Print</button>
          <button className="btn btn-ghost btn-sm" onClick={onReset}>New statement</button>
        </div>
      </div>

      {accounts.length > 1 && (
        <div className="acct-switch" style={{ marginBottom: 22 }}>
          {accounts.map((a, i) => (
            <button key={i} className={`pill-tab ${i === sel ? 'active' : ''}`} onClick={() => setSel(i)}>
              {(a.profile.holders[0] || {}).name || `Account ${i + 1}`}
              <span className="cnt">{a.transactions.length}</span>
            </button>
          ))}
        </div>
      )}

      <KpiStrip analysis={analysis} />
      <ScoreCard score={analysis.score} />
      <CashflowCharts analysis={analysis} />

      <div className="panels-grid" style={{ marginTop: 24 }}>
        <IncomePanel analysis={analysis} />
        <ObligationsPanel analysis={analysis} />
      </div>

      <div style={{ marginTop: 24 }}>
        <FlagsPanel analysis={analysis} />
      </div>

      <AiReadCard
        account={account}
        analysis={analysis}
        provider={provider}
        apiKey={apiKey}
        model={model}
        onNeedKey={onNeedKey}
        onToast={onToast}
      />

      <StatementTable analysis={analysis} />
    </div>
  )
}

function parseISO(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '')
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : new Date(NaN)
}

// ---- export builders -------------------------------------------------------
function buildExport(account, a) {
  return {
    tool: 'Lens by Aonami Labs',
    disclaimer: 'Rule-based cashflow analysis. Synthetic/test data only — not for real credit decisions without validation.',
    account: {
      holder: (account.profile.holders[0] || {}).name,
      maskedAccNumber: account.meta.maskedAccNumber,
      type: account.summary.type,
      branch: account.summary.branch,
      ifscCode: account.summary.ifscCode,
    },
    period: a.period,
    aggregates: a.aggregates,
    income: a.income,
    obligations: a.obligations,
    ratios: { ...a.ratios, foir: isFinite(a.ratios.foir) ? a.ratios.foir : null, bufferMultiple: isFinite(a.ratios.bufferMultiple) ? a.ratios.bufferMultiple : null },
    balanceStats: a.balanceStats,
    monthlyBreakdown: a.monthlyBreakdown,
    score: a.score,
    flags: a.flags.map((f) => ({ id: f.id, severity: f.severity, label: f.label, detail: f.detail, evidenceCount: f.evidenceTxnIds.length })),
  }
}

function underwritingNote(account, a) {
  const name = (account.profile.holders[0] || {}).name || 'Applicant'
  const raised = a.flags.filter((f) => f.severity !== 'clean')
  const lines = [
    `LENS CASHFLOW NOTE — ${name} (${account.meta.maskedAccNumber || '—'})`,
    `Period: ${a.period.startDate} to ${a.period.endDate} (${a.period.months} months)`,
    ``,
    `Cashflow score: ${a.score.score}/100 — Band ${a.score.band.letter} (${a.score.band.label})`,
    `Estimated monthly income: ${formatINR(a.income.estMonthlyIncome)} (${a.income.regularity}, ${a.income.incomeMonths}/${a.period.months} months)`,
    `Monthly obligations: ${formatINR(a.obligations.monthlyObligations)} (loan EMIs ${formatINR(a.obligations.loanEmiTotal)})`,
    `FOIR: ${a.ratios.foirPct} | Monthly surplus: ${formatINR(a.ratios.monthlySurplus)} | Savings rate: ${a.ratios.savingsRatePct}`,
    `Avg balance: ${formatINR(a.balanceStats.avg)} | Buffer: ${isFinite(a.ratios.bufferMultiple) ? a.ratios.bufferMultiple + 'x' : 'n/a'} monthly obligations`,
    ``,
    `Risk flags: ${raised.length ? raised.map((f) => f.label).join(', ') : 'none raised — all checks clean'}`,
    ...raised.map((f) => `  - ${f.label}: ${f.detail}`),
    ``,
    `Computed locally by Lens (rule-based engine). Trust nothing — verify every line against the statement.`,
  ]
  return lines.join('\n')
}
