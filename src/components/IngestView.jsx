import React, { useRef, useState } from 'react'
import { I } from '../icons.jsx'
import { detectFormat } from '../parser.js'

export function IngestView({ onAnalyze, onLoadSample, onToast }) {
  const [text, setText] = useState('')
  const [drag, setDrag] = useState(false)
  const fileRef = useRef(null)
  const format = detectFormat(text)

  const readFile = (file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => setText(String(e.target.result || ''))
    reader.onerror = () => onToast({ kind: 'error', msg: 'Could not read that file.' })
    reader.readAsText(file)
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDrag(false)
    const file = e.dataTransfer.files?.[0]
    if (file) readFile(file)
  }

  return (
    <div className="ingest-wrap">
      <div className="card ingest-card">
        <div className="ic-head">
          <span className="eyebrow">Ingest</span>
          <h1 className="h-page">Load an AA statement</h1>
          <p className="muted" style={{ fontSize: 13.5 }}>
            Drop a ReBIT <span className="mono">deposit</span> statement — XML or JSON, including raw Forge output.
            Everything is parsed and scored locally in your browser.
          </p>
        </div>

        <div
          className={`dropzone ${drag ? 'drag' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
        >
          <span className="dz-icon"><I.Upload size={22} /></span>
          <span className="dz-title">Drop XML / JSON / TXT here</span>
          <span className="dz-sub">
            or <span className="dz-link" onClick={() => fileRef.current?.click()}>browse your files</span>
          </span>
          <input
            ref={fileRef}
            type="file"
            accept=".xml,.json,.txt,application/xml,application/json,text/plain"
            style={{ display: 'none' }}
            onChange={(e) => readFile(e.target.files?.[0])}
          />
        </div>

        <textarea
          className="paste-area"
          placeholder="…or paste a ReBIT deposit statement / Forge output here"
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
        />

        <div className="ingest-meta">
          {text.trim() ? (
            <>
              <span className={`chip ${format === 'XML' ? 'chip-blue' : 'chip-grey'}`}>{format || '—'}</span>
              <span><I.Doc size={14} style={{ verticalAlign: '-2px' }} /> {text.length.toLocaleString('en-IN')} chars detected</span>
            </>
          ) : (
            <span className="muted">No input yet — paste, drop a file, or load the sample.</span>
          )}
        </div>

        <div className="ingest-actions">
          <button
            className="btn btn-blue"
            disabled={!text.trim()}
            onClick={() => onAnalyze(text)}
          >
            Analyze <I.ArrowRight size={15} />
          </button>
          <button className="btn btn-outline" onClick={onLoadSample}>
            <I.Doc size={15} /> Load sample
          </button>
          {text.trim() && (
            <button className="btn btn-ghost" onClick={() => setText('')}>Clear</button>
          )}
        </div>
      </div>
    </div>
  )
}
