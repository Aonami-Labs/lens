// engine.js — the deterministic analysis engine. Pure functions only.
// analyze(account) -> analysis. No AI, no network, no randomness.
// Every figure here is auditable: it traces back to specific transactions.
// The AI layer (narrate.js) only explains what this file computes.

import { scoreCashflow } from './score.js'

// ---------------------------------------------------------------------------
// Regex vocab — kept here so the rules are visible and reviewable.
// ---------------------------------------------------------------------------
const SALARY_RE = /SALARY|SAL\b|PAYROLL|NEFT.*SAL/i
const OBLIGATION_RE = /EMI|ACH|NACH|LOAN|RENT|SIP|INSURANCE|PREMIUM/i
const LOAN_RE = /EMI|LOAN|NACH|ACH/i
// Well-known discretionary spend merchants (food, ride-hail, quick-commerce,
// e-commerce, fuel). These can recur monthly at a stable amount, so we exclude
// them from the frequency-based obligation path — standard merchant
// categorisation, not a fixed commitment.
const DISCRETIONARY_RE = /SWIGGY|ZOMATO|EATCLUB|UBER|OLA|RAPIDO|AMAZON|FLIPKART|MYNTRA|AJIO|BIGBASKET|BLINKIT|ZEPTO|DMART|INDIANOIL|HPCL|BHARATPETRO|ATM WDL/i
const RETURN_RE = /RETURN|RTN|REVERSAL|REVERSED|INSUFFICIENT|ECS RTN|CHEQUE RETURN|NACH RET|BOUNCE|I\/W RET/i
const INTEREST_RE = /INT\.?PD|INTEREST/i
const REFUND_RE = /REFUND|REV\b/i

// ---------------------------------------------------------------------------
// Small numeric helpers
// ---------------------------------------------------------------------------
const sum = (arr) => arr.reduce((a, b) => a + b, 0)
const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100

function median(arr) {
  if (!arr.length) return 0
  const s = [...arr].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

function mean(arr) {
  return arr.length ? sum(arr) / arr.length : 0
}

// coefficient of variation (std / mean), guarded
function cv(arr) {
  if (arr.length < 2) return 0
  const m = mean(arr)
  if (m === 0) return 0
  const variance = mean(arr.map((x) => (x - m) ** 2))
  return Math.sqrt(variance) / Math.abs(m)
}

// ---------------------------------------------------------------------------
// Date / month helpers (all UTC so the calendar month never timezone-shifts)
// ---------------------------------------------------------------------------
const pad = (n) => String(n).padStart(2, '0')
const monthKey = (d) => (isNaN(d.getTime()) ? '0000-00' : `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`)

function parseYMD(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '')
  if (!m) return null
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
}

function monthSpan(startStr, endStr) {
  const a = parseYMD(startStr)
  const b = parseYMD(endStr)
  if (!a || !b) return []
  const out = []
  let y = a.getUTCFullYear()
  let mo = a.getUTCMonth()
  const endIdx = b.getUTCFullYear() * 12 + b.getUTCMonth()
  while (y * 12 + mo <= endIdx) {
    out.push(`${y}-${pad(mo + 1)}`)
    mo++
    if (mo > 11) { mo = 0; y++ }
  }
  return out
}

// ---------------------------------------------------------------------------
// Recurring-payment detection.
//
// We group by narration bucket (first ~3 alpha tokens), NOT by a fixed amount
// band — month-to-month jitter on a real EMI/rent would otherwise scatter one
// payment across several bands and triple-count it. A group is "recurring" when
// it lands in most months at a *stable* amount (low coefficient of variation),
// or its narration matches a known obligation/salary keyword. Finally we merge
// groups that are the same payment seen under two narration styles (e.g.
// "ACH DEBIT CAR" vs "NACH CAR LOAN") by a shared significant token + similar
// amount, so each obligation is counted exactly once.
// ---------------------------------------------------------------------------
const AMOUNT_STABILITY_CV = 0.2 // <= this CV counts as "similar amount"

// Generic banking words carry no identity — ignored when matching variants.
const GENERIC_TOKENS = new Set([
  'ACH', 'NACH', 'UPI', 'NEFT', 'POS', 'ATM', 'CASH', 'OTHERS', 'FT',
  'DEBIT', 'CREDIT', 'AUTOPAY', 'WDL', 'CHGS', 'PYMT', 'PAYMENT', 'TXN',
])

function narrationBucket(narration) {
  const tokens = String(narration || '')
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter((t) => t.length >= 3)
  return tokens.slice(0, 3).join(' ') || 'UNLABELLED'
}

const sigTokens = (bucket) => bucket.split(' ').filter((t) => !GENERIC_TOKENS.has(t))

function refreshGroup(g) {
  g.amounts = g.txns.map((t) => t.amount)
  g.medianAmount = round2(median(g.amounts))
  g.months = new Set(g.txns.map((t) => monthKey(t.ts)))
  g.distinctMonths = g.months.size
  g.amountCv = cv(g.amounts)
  g.total = round2(sum(g.amounts))
  g.sampleNarration = g.txns[0].narration
  g.tokens = sigTokens(g.label)
  return g
}

function groupByBucket(txns) {
  const groups = new Map()
  for (const t of txns) {
    const label = narrationBucket(t.narration)
    if (!groups.has(label)) groups.set(label, { label, txns: [] })
    groups.get(label).txns.push(t)
  }
  return [...groups.values()].map(refreshGroup)
}

// Keep groups that recur at a stable amount, or match the keyword regex.
// A fixed obligation bills about once per cycle, so the frequency path also
// requires ~one transaction per active month — this rejects high-frequency
// discretionary spend (food, transport) that happens to cluster at a price cap.
function selectRecurring(groups, regex, threshold) {
  return groups.filter((g) => {
    if (g.txns.some((t) => regex.test(t.narration))) return true
    if (g.txns.some((t) => DISCRETIONARY_RE.test(t.narration))) return false
    const perMonth = g.txns.length / g.distinctMonths
    return g.distinctMonths >= threshold && g.amountCv <= AMOUNT_STABILITY_CV && perMonth <= 1.35
  })
}

const within = (a, b, frac) => Math.abs(a - b) <= frac * Math.max(Math.abs(a), Math.abs(b), 1)

// Merge groups that are the same payment under different narration styles:
// they share a non-generic token and have a similar median amount.
function mergeVariants(groups) {
  const out = []
  for (const g of [...groups].sort((a, b) => b.total - a.total)) {
    const host = out.find(
      (r) => r.tokens.some((tk) => g.tokens.includes(tk)) && within(r.medianAmount, g.medianAmount, 0.15),
    )
    if (host) {
      host.txns = host.txns.concat(g.txns)
      refreshGroup(host)
    } else {
      out.push(refreshGroup({ label: g.label, txns: [...g.txns] }))
    }
  }
  return out
}

// ---------------------------------------------------------------------------
// MAIN
// ---------------------------------------------------------------------------
export function analyze(account) {
  const txns = account.transactions
  const startDate = account.startDate
  const endDate = account.endDate
  const monthsList = monthSpan(startDate, endDate)
  const months = Math.max(1, monthsList.length || 1)
  const threshold = Math.ceil(months * 0.6)

  const credits = txns.filter((t) => t.type === 'CREDIT')
  const debits = txns.filter((t) => t.type === 'DEBIT')

  const totalCredits = round2(sum(credits.map((t) => t.amount)))
  const totalDebits = round2(sum(debits.map((t) => t.amount)))
  const netFlow = round2(totalCredits - totalDebits)

  // ---- 3.2 Income detection -------------------------------------------------
  const creditGroups = groupByBucket(credits)
  const incomeGroups = mergeVariants(selectRecurring(creditGroups, SALARY_RE, threshold))
  const incomeTxnIds = new Set(incomeGroups.flatMap((g) => g.txns.map((t) => t.txnId)))

  // monthly income totals (sum of income-group credits per calendar month)
  const incomeByMonth = {}
  for (const t of credits) {
    if (incomeTxnIds.has(t.txnId)) {
      const k = monthKey(t.ts)
      incomeByMonth[k] = (incomeByMonth[k] || 0) + t.amount
    }
  }
  const incomeMonthKeys = Object.keys(incomeByMonth)
  const monthlyIncomeTotals = incomeMonthKeys.map((k) => incomeByMonth[k])
  const estMonthlyIncome = round2(median(monthlyIncomeTotals))
  const incomeMonthsCount = incomeMonthKeys.length
  const incomeRatio = incomeMonthsCount / months
  const incomeRegularity =
    incomeRatio >= 0.9 ? 'stable' : incomeRatio >= 0.5 ? 'irregular' : 'sparse'
  const incomeCv = cv(incomeGroups.flatMap((g) => g.amounts))

  // detected income credits, sorted by total contribution
  const detectedIncome = incomeGroups
    .map((g) => ({
      label: g.label,
      sampleNarration: g.sampleNarration,
      medianAmount: g.medianAmount,
      months: g.distinctMonths,
      count: g.txns.length,
      total: round2(sum(g.amounts)),
    }))
    .sort((a, b) => b.total - a.total)

  // other (non-income) credits, classified
  const otherCredits = credits
    .filter((t) => !incomeTxnIds.has(t.txnId))
    .map((t) => ({
      txnId: t.txnId,
      narration: t.narration,
      amount: t.amount,
      ts: t.ts,
      kind: INTEREST_RE.test(t.narration)
        ? 'interest'
        : REFUND_RE.test(t.narration)
          ? 'refund'
          : 'transfer-in',
    }))

  // ---- 3.3 Obligation detection --------------------------------------------
  const debitGroups = groupByBucket(debits)
  const obligationGroups = mergeVariants(selectRecurring(debitGroups, OBLIGATION_RE, threshold))
  const obligationTxnIds = new Set(obligationGroups.flatMap((g) => g.txns.map((t) => t.txnId)))
  const monthlyObligations = round2(sum(obligationGroups.map((g) => g.medianAmount)))

  const detectedObligations = obligationGroups
    .map((g) => ({
      label: g.label,
      sampleNarration: g.sampleNarration,
      amount: g.medianAmount,
      months: g.distinctMonths,
      count: g.txns.length,
      isLoan: g.txns.some((t) => LOAN_RE.test(t.narration)),
    }))
    .sort((a, b) => b.amount - a.amount)

  const loanEmiTotal = round2(sum(detectedObligations.filter((o) => o.isLoan).map((o) => o.amount)))

  // ---- discretionary --------------------------------------------------------
  const discretionaryTxns = debits.filter((t) => !obligationTxnIds.has(t.txnId))
  const totalDiscretionary = round2(sum(discretionaryTxns.map((t) => t.amount)))
  const avgMonthlyDiscretionary = round2(totalDiscretionary / months)

  // ---- 3.1 monthly breakdown + balance stats --------------------------------
  const byMonth = {}
  for (const k of monthsList) byMonth[k] = { month: k, inflow: 0, outflow: 0, net: 0, endBalance: null, lastTs: -Infinity }
  for (const t of txns) {
    const k = monthKey(t.ts)
    if (!byMonth[k]) byMonth[k] = { month: k, inflow: 0, outflow: 0, net: 0, endBalance: null, lastTs: -Infinity }
    if (t.type === 'CREDIT') byMonth[k].inflow += t.amount
    else byMonth[k].outflow += t.amount
    const tt = t.ts.getTime()
    if (!isNaN(tt) && tt >= byMonth[k].lastTs) {
      byMonth[k].lastTs = tt
      byMonth[k].endBalance = t.currentBalance
    }
  }
  const monthlyBreakdown = Object.values(byMonth)
    .filter((m) => m.month !== '0000-00')
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({
      month: m.month,
      inflow: round2(m.inflow),
      outflow: round2(m.outflow),
      net: round2(m.inflow - m.outflow),
      endBalance: m.endBalance,
    }))

  const balances = txns.map((t) => t.currentBalance)
  const balanceStats = {
    avg: round2(mean(balances)),
    median: round2(median(balances)),
    min: balances.length ? Math.min(...balances) : 0,
    max: balances.length ? Math.max(...balances) : 0,
  }
  const netVolatility = round2(cv(monthlyBreakdown.map((m) => m.net)))

  // ---- 3.4 ratios -----------------------------------------------------------
  const foir = estMonthlyIncome > 0 ? monthlyObligations / estMonthlyIncome : Infinity
  const monthlySurplus = round2(estMonthlyIncome - monthlyObligations - avgMonthlyDiscretionary)
  const savingsRate = totalCredits > 0 ? round2(netFlow / totalCredits) : 0
  const bufferMultiple = monthlyObligations > 0 ? round2(balanceStats.avg / monthlyObligations) : Infinity

  const ratios = {
    foir,
    foirPct: foir === Infinity ? '>999%' : `${Math.round(foir * 100)}%`,
    monthlySurplus,
    savingsRate,
    savingsRatePct: `${Math.round(savingsRate * 100)}%`,
    bufferMultiple,
    avgMonthlyDiscretionary,
  }

  // ---- 3.5 risk flags (each carries the evidence that triggered it) ---------
  const flags = buildFlags({
    txns,
    monthsList,
    incomeByMonth,
    monthlyObligations,
    incomeCv,
  })

  // ---- 3.7 categorisation ---------------------------------------------------
  const categorised = txns.map((t) => ({
    ...t,
    category: incomeTxnIds.has(t.txnId)
      ? 'income'
      : obligationTxnIds.has(t.txnId)
        ? 'obligation'
        : t.type === 'CREDIT'
          ? 'other-credit'
          : 'discretionary',
  }))

  const analysis = {
    period: { startDate, endDate, months },
    aggregates: { totalCredits, totalDebits, netFlow },
    monthlyBreakdown,
    balanceStats,
    netVolatility,
    income: {
      estMonthlyIncome,
      regularity: incomeRegularity,
      regularityRatio: round2(incomeRatio),
      incomeMonths: incomeMonthsCount,
      cv: round2(incomeCv),
      detected: detectedIncome,
      otherCredits,
    },
    obligations: {
      monthlyObligations,
      loanEmiTotal,
      detected: detectedObligations,
      discretionaryMonthly: avgMonthlyDiscretionary,
    },
    ratios,
    flags,
    transactions: categorised,
  }

  analysis.score = scoreCashflow(analysis)
  return analysis
}

// ---------------------------------------------------------------------------
// Flag builder — returns one row per check, clean or raised, always with the
// evidence transaction ids so a reviewer can trace every conclusion.
// ---------------------------------------------------------------------------
function buildFlags({ txns, monthsList, incomeByMonth, monthlyObligations, incomeCv }) {
  const flags = []

  // 1. Bounced / returned
  const returnHits = txns.filter((t) => RETURN_RE.test(t.narration))
  const reversalHits = findReversals(txns)
  const bounceIds = [...new Set([...returnHits, ...reversalHits].map((t) => t.txnId))]
  flags.push({
    id: 'bounces',
    label: 'Bounced / returned',
    severity: bounceIds.length ? 'flag' : 'clean',
    detail: bounceIds.length
      ? `${bounceIds.length} return / reversal event${bounceIds.length > 1 ? 's' : ''} detected.`
      : 'No returns, reversals, or insufficient-funds events.',
    evidenceTxnIds: bounceIds,
  })

  // 2. Negative / OD usage
  const negHits = txns.filter((t) => t.currentBalance < 0)
  flags.push({
    id: 'negative',
    label: 'Negative balance / OD usage',
    severity: negHits.length ? 'flag' : 'clean',
    detail: negHits.length
      ? `Balance went negative at ${negHits.length} point${negHits.length > 1 ? 's' : ''}.`
      : 'Balance stayed positive throughout the period.',
    evidenceTxnIds: negHits.map((t) => t.txnId),
  })

  // 3. Thin buffer — points where balance < 0.25 x monthly obligations
  const thinThreshold = 0.25 * monthlyObligations
  const thinHits = monthlyObligations > 0 ? txns.filter((t) => t.currentBalance < thinThreshold) : []
  flags.push({
    id: 'thin-buffer',
    label: 'Thin buffer',
    severity: thinHits.length ? 'watch' : 'clean',
    detail: monthlyObligations > 0
      ? thinHits.length
        ? `Balance dropped below 25% of monthly obligations (₹ ${formatNum(thinThreshold)}) at ${thinHits.length} point${thinHits.length > 1 ? 's' : ''}.`
        : `Balance never dropped below 25% of monthly obligations (₹ ${formatNum(thinThreshold)}).`
      : 'No recurring obligations detected to assess buffer against.',
    evidenceTxnIds: thinHits.map((t) => t.txnId),
  })

  // 4. Income gap — any calendar month with no detected income credit
  const gapMonths = monthsList.filter((k) => !(incomeByMonth[k] > 0))
  flags.push({
    id: 'income-gap',
    label: 'Income gap',
    severity: gapMonths.length ? 'watch' : 'clean',
    detail: gapMonths.length
      ? `No income credit detected in: ${gapMonths.join(', ')}.`
      : 'An income credit was detected in every month of the period.',
    evidenceTxnIds: [],
    evidenceMonths: gapMonths,
  })

  // 5. Volatile income — CV of income amounts above threshold
  flags.push({
    id: 'volatile-income',
    label: 'Volatile income',
    severity: incomeCv > 0.35 ? 'watch' : 'clean',
    detail: `Income amount variation (CV) is ${incomeCv.toFixed(2)} ${incomeCv > 0.35 ? '— above the 0.35 watch line.' : '— within the stable range (≤ 0.35).'}`,
    evidenceTxnIds: [],
  })

  return flags
}

// A CREDIT that exactly reverses a prior DEBIT (same amount, within 3 days).
function findReversals(txns) {
  const out = []
  const DAY = 86400000
  const debits = txns.filter((t) => t.type === 'DEBIT' && !isNaN(t.ts.getTime()))
  for (const c of txns) {
    if (c.type !== 'CREDIT' || isNaN(c.ts.getTime())) continue
    const match = debits.find(
      (d) =>
        Math.abs(d.amount - c.amount) < 0.01 &&
        d.ts.getTime() <= c.ts.getTime() &&
        c.ts.getTime() - d.ts.getTime() <= 3 * DAY,
    )
    if (match) out.push(c)
  }
  return out
}

function formatNum(n) {
  return Math.round(n).toLocaleString('en-IN')
}
