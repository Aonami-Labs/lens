import React, { useState } from 'react'
import { I } from '../icons.jsx'
import { formatINR, formatDate } from '../format.js'

const PAGE = 50
const CAT_LABEL = {
  income: 'Income',
  obligation: 'Obligation',
  discretionary: 'Discretionary',
  'other-credit': 'Other credit',
}

export function StatementTable({ analysis }) {
  const [page, setPage] = useState(0)
  const rows = analysis.transactions
  const pages = Math.max(1, Math.ceil(rows.length / PAGE))
  const slice = rows.slice(page * PAGE, page * PAGE + PAGE)

  return (
    <div className="card card-flat">
      <div className="card-head" style={{ padding: '20px 24px 0', marginBottom: 14 }}>
        <div className="ch-titles">
          <span className="eyebrow-muted">Statement</span>
          <span className="h-card">All transactions ({rows.length})</span>
        </div>
      </div>

      <div className="tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Date</th>
              <th>Narration</th>
              <th>Category</th>
              <th>Mode</th>
              <th className="right">Amount</th>
              <th className="right">Balance</th>
            </tr>
          </thead>
          <tbody>
            {slice.map((t) => (
              <tr key={t.txnId}>
                <td className="num-col">{formatDate(t.ts)}</td>
                <td className="narr" title={t.narration}>{t.narration}</td>
                <td><span className={`cat cat-${t.category}`}>{CAT_LABEL[t.category]}</span></td>
                <td><span className="mode-tag">{t.mode || '—'}</span></td>
                <td className={`right num-col ${t.type === 'CREDIT' ? 'txn-credit' : 'txn-debit'}`}>
                  {t.type === 'CREDIT' ? '+' : '−'}{formatINR(t.amount).replace('₹ ', '₹ ')}
                </td>
                <td className="right num-col">{formatINR(t.currentBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="pager">
          <span className="p-info">
            Showing {page * PAGE + 1}–{Math.min((page + 1) * PAGE, rows.length)} of {rows.length}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline btn-sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
              <I.ChevronLeft size={14} /> Prev
            </button>
            <button className="btn btn-outline btn-sm" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>
              Next <I.ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
