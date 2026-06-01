// score.js — the transparent cashflow score. Published weights, no black box.
// Each component returns the points it earned out of its weight, so the
// ScoreCard can render an audit-grade breakdown bar for every line.

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const round1 = (x) => Math.round(x * 10) / 10

export const WEIGHTS = {
  incomeRegularity: 25,
  foirHealth: 25,
  surplus: 20,
  buffer: 15,
  cleanRecord: 15,
}

export function scoreCashflow(analysis) {
  const { income, ratios, balanceStats, obligations, flags } = analysis

  // 1. Income regularity (25) — months with income / total months.
  const incomeRegularity = round1(WEIGHTS.incomeRegularity * clamp(income.regularityRatio, 0, 1))

  // 2. FOIR health (25) — full marks < 40%, linear to 0 at >= 80%.
  const foir = ratios.foir
  let foirFrac
  if (!isFinite(foir)) foirFrac = 0
  else if (foir <= 0.4) foirFrac = 1
  else if (foir >= 0.8) foirFrac = 0
  else foirFrac = (0.8 - foir) / (0.8 - 0.4)
  const foirHealth = round1(WEIGHTS.foirHealth * clamp(foirFrac, 0, 1))

  // 3. Surplus / savings rate (20) — half on savings rate (25% = full),
  //    half on monthly surplus as a share of income (20% = full).
  const savingsPart = 10 * clamp(ratios.savingsRate / 0.25, 0, 1)
  const surplusRatio =
    income.estMonthlyIncome > 0
      ? ratios.monthlySurplus / income.estMonthlyIncome
      : ratios.monthlySurplus > 0
        ? 1
        : 0
  const surplusPart = 10 * clamp(surplusRatio / 0.2, 0, 1)
  const surplus = round1(clamp(savingsPart + surplusPart, 0, WEIGHTS.surplus))

  // 4. Balance buffer (15) — avg balance ÷ monthly obligations, 2x = full.
  const bufferFrac = !isFinite(ratios.bufferMultiple) ? 1 : clamp(ratios.bufferMultiple / 2, 0, 1)
  const buffer = round1(WEIGHTS.buffer * bufferFrac)

  // 5. Clean record (15) — start full, subtract for raised risk flags.
  const f = (id) => flags.find((x) => x.id === id) || { evidenceTxnIds: [], severity: 'clean' }
  const bounces = f('bounces').evidenceTxnIds.length
  const negatives = f('negative').evidenceTxnIds.length
  const thin = f('thin-buffer').severity !== 'clean'
  let cleanPts = WEIGHTS.cleanRecord
  cleanPts -= bounces * 5
  cleanPts -= negatives * 5
  cleanPts -= thin ? 3 : 0
  const cleanRecord = round1(clamp(cleanPts, 0, WEIGHTS.cleanRecord))

  const components = [
    { label: 'Income regularity', weight: WEIGHTS.incomeRegularity, earned: incomeRegularity },
    { label: 'FOIR health', weight: WEIGHTS.foirHealth, earned: foirHealth },
    { label: 'Surplus / savings rate', weight: WEIGHTS.surplus, earned: surplus },
    { label: 'Balance buffer', weight: WEIGHTS.buffer, earned: buffer },
    { label: 'Clean record', weight: WEIGHTS.cleanRecord, earned: cleanRecord },
  ]

  const score = Math.round(components.reduce((a, c) => a + c.earned, 0))
  return { score, band: bandFor(score), components }
}

export function bandFor(score) {
  if (score >= 80) return { letter: 'A', label: 'Clean', tone: 'success' }
  if (score >= 65) return { letter: 'B', label: 'Solid', tone: 'success' }
  if (score >= 50) return { letter: 'C', label: 'Watch', tone: 'warning' }
  if (score >= 35) return { letter: 'D', label: 'Stretched', tone: 'warning' }
  return { letter: 'E', label: 'High risk', tone: 'error' }
}
