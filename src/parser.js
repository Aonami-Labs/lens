// parser.js — ReBIT `deposit` XML/JSON -> one internal account model.
// The internal model is byte-compatible with Forge's generator output, so
// Forge output (XML or JSON) pastes straight into Lens. No network, no deps.

// ---------------------------------------------------------------------------
// Public entry: parse(text) -> { accounts: [internalAccount], format: 'XML'|'JSON' }
// Throws on unrecoverable failure; caller shows an Aonami-voice toast.
// ---------------------------------------------------------------------------
export function detectFormat(text) {
  const t = (text || '').trim()
  if (!t) return null
  if (t[0] === '<') return 'XML'
  if (t[0] === '{' || t[0] === '[') return 'JSON'
  // last resort: sniff for a tag
  if (/<\s*Account/i.test(t)) return 'XML'
  return 'JSON'
}

export function parse(text) {
  const format = detectFormat(text)
  if (!format) throw new Error('Empty input — paste a ReBIT deposit statement or load the sample.')
  const accounts = format === 'XML' ? parseXML(text) : parseJSON(text)
  if (!accounts.length) throw new Error('No account nodes found. Expecting ReBIT deposit XML or JSON.')
  return { accounts, format }
}

// ---------------------------------------------------------------------------
// Coercion helpers
// ---------------------------------------------------------------------------
const num = (v) => {
  if (v === undefined || v === null || v === '') return 0
  const n = Number(String(v).replace(/[, ]/g, ''))
  return Number.isFinite(n) ? n : 0
}

const str = (v) => (v === undefined || v === null ? '' : String(v))

function parseTs(ts, valueDate) {
  const raw = ts || valueDate
  if (!raw) return new Date(NaN)
  const d = new Date(raw)
  if (!isNaN(d.getTime())) return d
  // bare YYYY-MM-DD -> treat as UTC midnight
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw)
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
  return new Date(NaN)
}

// ---------------------------------------------------------------------------
// JSON path — tolerant of envelope shape. Recursively collect account nodes.
// An "account node" is any object that carries a transactions container
// (transactions/Transactions) alongside a profile or summary.
// ---------------------------------------------------------------------------
function parseJSON(text) {
  let root
  try {
    root = JSON.parse(text)
  } catch (e) {
    throw new Error('Invalid JSON — check the statement is well-formed.')
  }
  const found = []
  collectAccountNodes(root, found)
  return found.map(normalizeJsonAccount)
}

function isAccountNode(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return false
  const hasTxns = o.transactions || o.Transactions
  const hasMeta = o.summary || o.Summary || o.profile || o.Profile
  return !!(hasTxns && hasMeta)
}

function collectAccountNodes(node, out, depth = 0) {
  if (depth > 8 || node == null || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const item of node) collectAccountNodes(item, out, depth + 1)
    return
  }
  // explicit wrappers first
  const explicit = node.account || node.Account
  if (isAccountNode(explicit)) {
    out.push(explicit)
    return
  }
  if (isAccountNode(node)) {
    out.push(node)
    return
  }
  for (const key of Object.keys(node)) collectAccountNodes(node[key], out, depth + 1)
}

function normalizeJsonAccount(a) {
  const profile = a.profile || a.Profile || {}
  const holdersWrap = profile.holders || profile.Holders || {}
  let holderList = holdersWrap.holder || holdersWrap.Holder || []
  if (!Array.isArray(holderList)) holderList = [holderList]
  const holders = holderList.filter(Boolean).map((h) => ({
    name: str(h.name),
    dob: str(h.dob),
    mobile: str(h.mobile),
    nominee: str(h.nominee),
    landline: str(h.landline),
    address: str(h.address),
    email: str(h.email),
    pan: str(h.pan),
    ckycCompliance: str(h.ckycCompliance),
  }))

  const s = a.summary || a.Summary || {}
  const pending = s.pending || s.Pending || {}
  const summary = {
    currentBalance: num(s.currentBalance),
    currency: str(s.currency) || 'INR',
    type: str(s.type),
    branch: str(s.branch),
    facility: str(s.facility),
    ifscCode: str(s.ifscCode),
    micrCode: str(s.micrCode),
    openingDate: str(s.openingDate),
    status: str(s.status),
    odLimit: num(s.currentODLimit),
    pending: num(pending.amount),
  }

  const txWrap = a.transactions || a.Transactions || {}
  let txList = txWrap.transaction || txWrap.Transaction || []
  if (!Array.isArray(txList)) txList = [txList]
  const transactions = txList.filter(Boolean).map((t) => buildTxn({
    type: t.type,
    mode: t.mode,
    amount: t.amount,
    currentBalance: t.currentBalance,
    transactionTimestamp: t.transactionTimestamp,
    valueDate: t.valueDate,
    txnId: t.txnId,
    narration: t.narration,
    reference: t.reference,
  }))

  return finalizeAccount({
    profile: { holders, type: str(holdersWrap.type) },
    summary,
    meta: {
      maskedAccNumber: str(a.maskedAccNumber),
      version: str(a.version),
      type: str(a.type),
      linkedAccRef: str(a.linkedAccRef),
    },
    startDate: str(txWrap.startDate),
    endDate: str(txWrap.endDate),
    transactions,
  })
}

// ---------------------------------------------------------------------------
// XML path — DOMParser. ReBIT carries everything as attributes.
// ---------------------------------------------------------------------------
function parseXML(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  const err = doc.querySelector('parsererror')
  if (err) throw new Error('Malformed XML — could not parse the statement.')
  const accountEls = doc.getElementsByTagName('Account')
  const els = accountEls.length ? Array.from(accountEls) : (doc.documentElement ? [doc.documentElement] : [])
  return els.map(normalizeXmlAccount).filter(Boolean)
}

const attr = (el, name) => (el && el.getAttribute ? str(el.getAttribute(name)) : '')
const firstChild = (el, tag) => (el ? el.getElementsByTagName(tag)[0] : null)

function normalizeXmlAccount(accEl) {
  if (!accEl) return null
  const profileEl = firstChild(accEl, 'Profile')
  const holdersEl = firstChild(profileEl, 'Holders')
  const holderEls = holdersEl ? Array.from(holdersEl.getElementsByTagName('Holder')) : []
  const holders = holderEls.map((h) => ({
    name: attr(h, 'name'),
    dob: attr(h, 'dob'),
    mobile: attr(h, 'mobile'),
    nominee: attr(h, 'nominee'),
    landline: attr(h, 'landline'),
    address: attr(h, 'address'),
    email: attr(h, 'email'),
    pan: attr(h, 'pan'),
    ckycCompliance: attr(h, 'ckycCompliance'),
  }))

  const sEl = firstChild(accEl, 'Summary')
  const pendingEl = firstChild(sEl, 'Pending')
  const summary = {
    currentBalance: num(attr(sEl, 'currentBalance')),
    currency: attr(sEl, 'currency') || 'INR',
    type: attr(sEl, 'type'),
    branch: attr(sEl, 'branch'),
    facility: attr(sEl, 'facility'),
    ifscCode: attr(sEl, 'ifscCode'),
    micrCode: attr(sEl, 'micrCode'),
    openingDate: attr(sEl, 'openingDate'),
    status: attr(sEl, 'status'),
    odLimit: num(attr(sEl, 'currentODLimit')),
    pending: num(attr(pendingEl, 'amount')),
  }

  const txEl = firstChild(accEl, 'Transactions')
  const txnEls = txEl ? Array.from(txEl.getElementsByTagName('Transaction')) : []
  const transactions = txnEls.map((t) => buildTxn({
    type: attr(t, 'type'),
    mode: attr(t, 'mode'),
    amount: attr(t, 'amount'),
    currentBalance: attr(t, 'currentBalance'),
    transactionTimestamp: attr(t, 'transactionTimestamp'),
    valueDate: attr(t, 'valueDate'),
    txnId: attr(t, 'txnId'),
    narration: attr(t, 'narration'),
    reference: attr(t, 'reference'),
  }))

  return finalizeAccount({
    profile: { holders, type: attr(holdersEl, 'type') },
    summary,
    meta: {
      maskedAccNumber: attr(accEl, 'maskedAccNumber'),
      version: attr(accEl, 'version'),
      type: attr(accEl, 'type'),
      linkedAccRef: attr(accEl, 'linkedAccRef'),
    },
    startDate: attr(txEl, 'startDate'),
    endDate: attr(txEl, 'endDate'),
    transactions,
  })
}

// ---------------------------------------------------------------------------
// Shared
// ---------------------------------------------------------------------------
let _txnSeq = 0
function buildTxn(raw) {
  const type = (str(raw.type).toUpperCase() === 'DEBIT') ? 'DEBIT' : 'CREDIT'
  return {
    type,
    mode: str(raw.mode),
    amount: num(raw.amount),
    currentBalance: num(raw.currentBalance),
    ts: parseTs(raw.transactionTimestamp, raw.valueDate),
    valueDate: str(raw.valueDate),
    txnId: str(raw.txnId) || `T${++_txnSeq}`,
    narration: str(raw.narration),
    reference: str(raw.reference),
  }
}

function finalizeAccount(acc) {
  // sort ascending by ts; NaN dates sink to the end stably
  acc.transactions.sort((a, b) => {
    const ta = a.ts.getTime()
    const tb = b.ts.getTime()
    if (isNaN(ta) && isNaN(tb)) return 0
    if (isNaN(ta)) return 1
    if (isNaN(tb)) return -1
    return ta - tb
  })
  // derive period if Transactions element omitted dates
  if (!acc.startDate && acc.transactions.length) acc.startDate = ymd(acc.transactions[0].ts)
  if (!acc.endDate && acc.transactions.length) acc.endDate = ymd(acc.transactions[acc.transactions.length - 1].ts)
  return acc
}

function ymd(d) {
  if (isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`
}
