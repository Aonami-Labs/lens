import React, { useState, useMemo } from 'react'
import { I } from '../icons.jsx'
import { formatINR, formatDate } from '../format.js'

const SEV = {
  clean: { dot: 'dot-green', chip: 'chip-success', label: 'Clean' },
  watch: { dot: 'dot-amber', chip: 'chip-warning', label: 'Watch' },
  flag: { dot: 'dot-red', chip: 'chip-error', label: 'Flagged' },
}

export function FlagsPanel({ analysis }) {
  const [open, setOpen] = useState({})
  const txnById = useMemo(() => {
    const m = new Map()
    for (const t of analysis.transactions) m.set(t.txnId, t)
    return m
  }, [analysis])

  const raised = analysis.flags.filter((f) => f.severity !== 'clean').length

  return (
    <div className="card">
      <div className="card-head">
        <div className="ch-titles">
          <span className="eyebrow">Risk flags</span>
          <span className="h-card">Evidence-backed checks</span>
        </div>
        <span className={`chip ${raised ? 'chip-error' : 'chip-success'}`}>
          {raised ? `${raised} raised` : 'all clean'}
        </span>
      </div>

      <div className="flags-list">
        {analysis.flags.map((f) => {
          const sev = SEV[f.severity]
          const hasEvidence = f.evidenceTxnIds.length > 0
          const isOpen = open[f.id]
          return (
            <div className="flag-row" key={f.id}>
              <div className="flag-head">
                <span className={`dot ${sev.dot}`} />
                <span className="fh-label">{f.label}</span>
                <span className={`chip ${sev.chip}`}>{sev.label}</span>
              </div>
              <div className="flag-detail">{f.detail}</div>

              {hasEvidence && (
                <>
                  <button
                    className={`flag-evidence-btn ${isOpen ? 'open' : ''}`}
                    onClick={() => setOpen((o) => ({ ...o, [f.id]: !o[f.id] }))}
                  >
                    <I.ChevronRight size={13} className="chev" />
                    {isOpen ? 'Hide' : 'Show'} {f.evidenceTxnIds.length} evidence transaction{f.evidenceTxnIds.length > 1 ? 's' : ''}
                  </button>
                  {isOpen && (
                    <div className="evidence-box">
                      {f.evidenceTxnIds.slice(0, 40).map((id) => {
                        const t = txnById.get(id)
                        if (!t) return null
                        return (
                          <div className="eb-row" key={id}>
                            <span>{formatDate(t.ts)}</span>
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.narration}</span>
                            <span className="eb-amt">{formatINR(t.amount)} · {formatINR(t.currentBalance)}</span>
                          </div>
                        )
                      })}
                      {f.evidenceTxnIds.length > 40 && (
                        <div className="evidence-empty">+ {f.evidenceTxnIds.length - 40} more…</div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
