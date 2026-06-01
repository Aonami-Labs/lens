// format.js — display helpers. All currency is INR with thousands separators;
// all data values render in mono with tabular numerals (handled in CSS).

export function formatINR(n, { decimals = 0 } = {}) {
  if (n === Infinity) return '∞'
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  const abs = Math.abs(n)
  const body = abs.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return `${n < 0 ? '-' : ''}₹ ${body}`
}

// Compact rupee for tight chart axes: ₹1.2L, ₹84k
export function formatCompactINR(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(1)}Cr`
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(1)}L`
  if (abs >= 1e3) return `${sign}₹${Math.round(abs / 1e3)}k`
  return `${sign}₹${Math.round(abs)}`
}

// 'YYYY-MM' -> 'Dec 25'
export function formatMonth(key) {
  const m = /^(\d{4})-(\d{2})$/.exec(key)
  if (!m) return key
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${MONTHS[+m[2] - 1]} ${m[1].slice(2)}`
}

// Date -> '25 Dec 2025'
export function formatDate(d) {
  if (!d || Number.isNaN(d.getTime?.())) return '—'
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

export function formatDateTime(d) {
  if (!d || Number.isNaN(d.getTime?.())) return '—'
  return `${formatDate(d)}`
}
