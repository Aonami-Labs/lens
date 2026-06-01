import React, { useEffect, useRef, useState } from 'react'
import { I } from './icons.jsx'
import { parse } from './parser.js'
import { DEFAULT_PROVIDER, defaultModelFor, getProvider } from './narrate.js'
import { ToastStack } from './components/Toast.jsx'
import { IngestView } from './components/IngestView.jsx'
import { Dashboard } from './components/Dashboard.jsx'
import { ByokModal } from './components/ByokModal.jsx'

export default function App() {
  const [view, setView] = useState('ingest')
  const [accounts, setAccounts] = useState(null)
  const [toasts, setToasts] = useState([])
  const [clock, setClock] = useState(() => new Date())
  // BYOK: held in memory only — never persisted to disk/localStorage.
  const [provider, setProvider] = useState(DEFAULT_PROVIDER)
  const [keys, setKeys] = useState({}) // provider id -> api key
  const [model, setModel] = useState(defaultModelFor(DEFAULT_PROVIDER))
  const [byokOpen, setByokOpen] = useState(false)
  const apiKey = keys[provider] || ''
  const toastId = useRef(0)

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const pushToast = (toast) => {
    const id = ++toastId.current
    setToasts((cur) => [...cur, { ...toast, id }])
    setTimeout(() => setToasts((cur) => cur.filter((x) => x.id !== id)), 5200)
  }

  const handleAnalyze = (text) => {
    try {
      const { accounts: parsed, format } = parse(text)
      if (!parsed.length) {
        pushToast({ kind: 'warn', msg: 'No accounts found. Check it’s a ReBIT deposit statement.' })
        return
      }
      const totalTxns = parsed.reduce((s, a) => s + a.transactions.length, 0)
      if (!totalTxns) {
        pushToast({ kind: 'warn', msg: 'Parsed the statement, but found zero transactions.' })
        return
      }
      setAccounts(parsed)
      setView('dashboard')
      pushToast({
        kind: 'success',
        msg: `Parsed ${parsed.length} account${parsed.length > 1 ? 's' : ''} · ${totalTxns} transactions · ${format}`,
      })
    } catch (err) {
      pushToast({ kind: 'error', msg: `Couldn’t parse that — ${err.message || 'unexpected format'}.` })
    }
  }

  const handleLoadSample = async () => {
    try {
      const res = await fetch('/sample-deposit.json')
      if (!res.ok) throw new Error(`sample not found (${res.status})`)
      handleAnalyze(await res.text())
    } catch (err) {
      pushToast({ kind: 'error', msg: `Couldn’t load the sample — ${err.message}.` })
    }
  }

  const handleReset = () => {
    setAccounts(null)
    setView('ingest')
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <span className="brand-mark"><I.Lens size={20} /></span>
          <span className="brand-text">
            <span className="brand-name">Lens</span>
            <span className="brand-sub">Aonami Labs</span>
          </span>
        </div>

        <div>
          <div className="side-section-label">Workspace</div>
          <nav className="nav">
            <button
              className={`nav-item ${view === 'ingest' ? 'active' : ''}`}
              onClick={() => setView('ingest')}
            >
              <I.Upload size={16} /> Ingest
            </button>
            <button
              className={`nav-item ${view === 'dashboard' ? 'active' : ''}`}
              disabled={!accounts}
              onClick={() => accounts && setView('dashboard')}
            >
              <I.Gauge size={16} /> Dashboard
            </button>
          </nav>
        </div>

        <div className="side-principle">
          <div className="sp-title">The engine decides,<br />the AI narrates</div>
          <div className="sp-body">
            Every number, flag, and score is computed locally by a transparent rule-based engine —
            fully auditable, no model in the loop.
          </div>
        </div>

        <div className="side-foot">
          Runs fully local &amp; offline. Synthetic / test data only — not for real credit
          decisions without validation.
        </div>
      </aside>

      <div>
        <header className="topbar">
          <div className="topbar-title">
            <span className="t-eyebrow">{view === 'dashboard' ? 'Analysis' : 'Ingest'}</span>
            <span className="t-main">
              {view === 'dashboard' ? 'Cashflow & underwriting read' : 'AA statement analyzer'}
            </span>
          </div>
          <div className="topbar-actions">
            <span className="clock-chip">
              <I.Activity size={14} />
              {clock.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
            </span>
            <button
              className={`btn btn-outline btn-icon ${apiKey ? 'has-key' : ''}`}
              title={apiKey ? `AI narration connected via ${getProvider(provider).label} — manage key` : 'Connect an AI provider key for narration'}
              onClick={() => setByokOpen(true)}
            >
              {apiKey ? <I.Key size={16} /> : <I.Settings size={16} />}
            </button>
          </div>
        </header>

        <main className="content">
          {view === 'dashboard' && accounts ? (
            <Dashboard
              accounts={accounts}
              onToast={pushToast}
              onReset={handleReset}
              provider={provider}
              apiKey={apiKey}
              model={model}
              onNeedKey={() => setByokOpen(true)}
            />
          ) : (
            <IngestView onAnalyze={handleAnalyze} onLoadSample={handleLoadSample} onToast={pushToast} />
          )}
        </main>
      </div>

      <ByokModal
        open={byokOpen}
        provider={provider}
        keys={keys}
        model={model}
        onSave={({ provider: pr, keys: ks, model: m }) => {
          setProvider(pr)
          setKeys(ks)
          setModel(m)
          setByokOpen(false)
          pushToast({ kind: 'success', msg: `${getProvider(pr).label} connected for this session. AI narration is ready.` })
        }}
        onClear={(pr) => {
          setKeys((ks) => {
            const next = { ...ks }
            delete next[pr]
            return next
          })
          setByokOpen(false)
          pushToast({ kind: 'info', msg: 'Key cleared. The engine still runs fully offline.' })
        }}
        onClose={() => setByokOpen(false)}
      />

      <ToastStack toasts={toasts} />
    </div>
  )
}
