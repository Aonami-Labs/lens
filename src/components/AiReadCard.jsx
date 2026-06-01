import React, { useEffect, useRef, useState } from 'react'
import { I } from '../icons.jsx'
import { narrate, getModelLabel, getProvider } from '../narrate.js'

// The AI narration layer. It only ever explains the figures the engine already
// computed (passed in via `analysis`) — it never recomputes the score. The key
// is held in App memory and forwarded straight to the selected provider.
export function AiReadCard({ account, analysis, provider, apiKey, model, onNeedKey, onToast }) {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const abortRef = useRef(null)

  // a fresh account/analysis or a provider/model switch invalidates the read
  useEffect(() => {
    setText('')
    setError('')
    abortRef.current?.abort()
  }, [account, analysis, provider, model])

  useEffect(() => () => abortRef.current?.abort(), [])

  const modelLabel = getModelLabel(provider, model)

  const run = async () => {
    if (!apiKey) {
      onNeedKey()
      return
    }
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError('')
    try {
      const out = await narrate({ provider, apiKey, model, account, analysis, signal: controller.signal })
      setText(out)
    } catch (err) {
      if (err.name === 'AbortError') return
      setError(err.message || 'Narration failed.')
      onToast?.({ kind: 'error', msg: err.message || 'Narration failed.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card ai-card" style={{ marginTop: 24 }}>
      <div className="card-head">
        <div className="ch-titles">
          <span className="eyebrow">AI read</span>
          <span className="h-card">Plain-language summary</span>
        </div>
        <span className={`chip ${apiKey ? 'chip-success' : 'chip-grey'}`}>
          {apiKey ? 'Key connected' : 'BYOK'}
        </span>
      </div>

      {text ? (
        <>
          <div className="ai-body">{text}</div>
          <div className="ai-foot">
            <span className="muted" style={{ fontSize: 11 }}>
              Narrated by {modelLabel} from the engine’s figures — not a recomputation. Verify against the statement.
            </span>
            <button className="btn btn-ghost btn-sm" onClick={run} disabled={loading}>
              <I.Sparkles size={14} /> Regenerate
            </button>
          </div>
        </>
      ) : (
        <div className="ai-empty">
          <p className="ae-hint">
            {error
              ? error
              : apiKey
                ? 'Generate a plain-English read of the figures above. The model only narrates what the engine computed — it never recomputes the score.'
                : 'Optional. Bring your own Anthropic key to have the figures above explained in plain English. The engine, score, and flags all work without it.'}
          </p>
          <button className="btn btn-blue" onClick={run} disabled={loading}>
            {loading ? (
              <>Generating…</>
            ) : apiKey ? (
              <><I.Sparkles size={15} /> {error ? 'Try again' : 'Generate plain-language read'} <I.ArrowRight size={15} /></>
            ) : (
              <><I.Key size={15} /> Connect a key</>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
