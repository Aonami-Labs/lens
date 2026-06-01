import React, { useEffect, useState } from 'react'
import { I } from '../icons.jsx'
import { PROVIDER_LIST, getProvider, defaultModelFor, DEFAULT_PROVIDER } from '../narrate.js'

export function ByokModal({ open, provider, keys, model, onSave, onClear, onClose }) {
  const [draftProvider, setDraftProvider] = useState(provider || DEFAULT_PROVIDER)
  const [draftKeys, setDraftKeys] = useState(keys || {})
  const [draftModel, setDraftModel] = useState(model || defaultModelFor(provider || DEFAULT_PROVIDER))
  const [show, setShow] = useState(false)

  // re-sync drafts whenever the modal is (re)opened
  useEffect(() => {
    if (open) {
      setDraftProvider(provider || DEFAULT_PROVIDER)
      setDraftKeys(keys || {})
      setDraftModel(model || defaultModelFor(provider || DEFAULT_PROVIDER))
      setShow(false)
    }
  }, [open, provider, keys, model])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const p = getProvider(draftProvider)
  const draftKey = draftKeys[draftProvider] || ''
  const trimmed = draftKey.trim()
  const looksValid = trimmed.startsWith(p.keyPrefix)

  const onProviderChange = (id) => {
    setDraftProvider(id)
    setDraftModel(defaultModelFor(id))
    setShow(false)
  }

  const setKey = (val) => setDraftKeys((k) => ({ ...k, [draftProvider]: val }))

  const save = () => {
    if (!trimmed) return
    onSave({
      provider: draftProvider,
      keys: { ...draftKeys, [draftProvider]: trimmed },
      model: draftModel,
    })
  }

  const connectedKey = (keys || {})[draftProvider]

  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="AI narration settings">
        <div className="modal-head">
          <div className="mh-titles">
            <span className="eyebrow">AI read · bring your own key</span>
            <span className="h-card">Connect {p.label}</span>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            <I.X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <p className="muted" style={{ fontSize: 12.5, lineHeight: 1.6 }}>
            The narration layer only explains figures the engine already computed — it never
            recomputes the score. The key is held in memory for this tab only, never saved to disk,
            and is sent to exactly one place: <span className="mono">{p.endpoint}</span>.
          </p>

          <label className="field-label">Provider</label>
          <select
            className="login-input"
            value={draftProvider}
            onChange={(e) => onProviderChange(e.target.value)}
          >
            {PROVIDER_LIST.map((prov) => (
              <option key={prov.id} value={prov.id}>{prov.label}</option>
            ))}
          </select>

          <label className="field-label">{p.label} API key</label>
          <div className="key-row">
            <input
              className="login-input mono"
              type={show ? 'text' : 'password'}
              placeholder={p.placeholder}
              value={draftKey}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => setKey(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && save()}
            />
            <button
              className="btn btn-outline btn-icon"
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? 'Hide key' : 'Show key'}
            >
              <I.Eye size={16} />
            </button>
          </div>
          {trimmed && !looksValid && (
            <span className="field-hint warn">{p.keyHint}</span>
          )}

          <label className="field-label">Model</label>
          <select
            className="login-input"
            value={draftModel}
            onChange={(e) => setDraftModel(e.target.value)}
          >
            {p.models.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </div>

        <div className="modal-foot">
          <span className="muted" style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <I.Shield size={13} /> {connectedKey ? `${p.label} key connected` : 'No key stored'}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            {connectedKey && (
              <button className="btn btn-ghost" onClick={() => onClear(draftProvider)}>Clear key</button>
            )}
            <button className="btn btn-blue" disabled={!trimmed} onClick={save}>
              <I.Key size={15} /> Save key
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
