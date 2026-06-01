// ---------------------------------------------------------------------------
// Phase 2 — the narration layer. The engine has already decided everything;
// this module only asks a model to explain those figures in plain English.
//
//   - It is GROUNDED: the model receives a FACTS block containing every number
//     it is allowed to mention, pre-formatted. It is told never to compute,
//     estimate, or invent a figure — only to narrate what the engine produced.
//   - It is BYOK and multi-provider: the key lives in memory only and is sent
//     to exactly one place — the selected provider's API — via a direct browser
//     call. Nothing else sees it.
// ---------------------------------------------------------------------------
import { formatINR } from './format.js'

// Every figure the model is permitted to reference, pre-formatted so it can
// only echo them — never recompute. Nothing here is derived by the model.
export function buildGroundingFacts(account, a) {
  const holder = (account.profile.holders[0] || {}).name || 'Applicant'
  const raised = a.flags.filter((f) => f.severity !== 'clean')
  const clean = a.flags.filter((f) => f.severity === 'clean')

  return {
    applicant: holder,
    maskedAccount: account.meta.maskedAccNumber || '—',
    accountType: account.summary.type || account.meta.type || 'DEPOSIT',
    period: `${a.period.startDate} to ${a.period.endDate} (${a.period.months} months)`,

    cashflowScore: `${a.score.score}/100`,
    band: `${a.score.band.letter} — ${a.score.band.label}`,
    scoreComponents: a.score.components.map(
      (c) => `${c.label}: ${c.earned} of ${c.weight}`
    ),

    estimatedMonthlyIncome: formatINR(a.income.estMonthlyIncome),
    incomeRegularity: a.income.regularity,
    incomeMonths: `${a.income.incomeMonths} of ${a.period.months} months`,
    incomeVariation: `CV ${a.income.cv}`,
    incomeSources: a.income.detected.map(
      (d) => `${d.label}: ${formatINR(d.amount)} median across ${d.months} months`
    ),

    monthlyObligations: formatINR(a.obligations.monthlyObligations),
    loanEmiTotal: formatINR(a.obligations.loanEmiTotal),
    obligationsDetected: a.obligations.detected.map(
      (d) => `${d.label}${d.isLoan ? ' (EMI)' : ''}: ${formatINR(d.amount)} × ${d.months} months`
    ),

    foir: a.ratios.foirPct,
    monthlySurplus: formatINR(a.ratios.monthlySurplus),
    savingsRate: a.ratios.savingsRatePct,
    bufferMultiple:
      a.ratios.bufferMultiple === Infinity || !isFinite(a.ratios.bufferMultiple)
        ? 'n/a'
        : `${a.ratios.bufferMultiple}x monthly obligations`,
    averageBalance: formatINR(a.balanceStats.avg),
    lowestBalance: formatINR(a.balanceStats.min),

    flagsRaised: raised.length
      ? raised.map((f) => `${f.label} [${f.severity}]: ${f.detail}`)
      : ['none — all checks clean'],
    flagsClean: clean.map((f) => f.label),
  }
}

const SYSTEM_PROMPT = `You are the narration layer of "Lens", a cashflow-analysis tool. A deterministic, rule-based engine has ALREADY computed every figure, the cashflow score, and the risk flags. They are handed to you as a JSON FACTS block.

Your only job is to explain those figures in plain English for a credit reviewer.

Hard rules — follow exactly:
- NEVER compute, estimate, recalculate, or invent any number. Use only values that appear verbatim in FACTS.
- NEVER contradict, second-guess, or "correct" the engine's score, band, or flags. Report them as given.
- If something is not in FACTS, do not mention it. Do not speculate about causes you cannot see.
- No markdown headers, bullet symbols, bold, or emojis. Write 2–4 short plain paragraphs.
- Plain, confident, neutral underwriting tone. No hype, no hedging filler.

You narrate. You do not decide.`

function buildUserPrompt(facts) {
  return `Here are the engine's FACTS:

${JSON.stringify(facts, null, 2)}

Write a 120–180 word plain-language summary for a reviewer, covering, in order:
1. The headline read — the cashflow score, band, and what it signals.
2. Income — how much, how regular, over how many months.
3. Obligations and FOIR — the monthly load and what the FOIR implies, plus surplus and buffer.
4. Risk flags — what was raised (or that all checks are clean) and what it means.

Close with one short sentence reminding the reader these figures are engine-computed from the statement and should be verified against it. Quote money figures exactly as written in FACTS.`
}

// ---------------------------------------------------------------------------
// Providers. Each defines its endpoint, how to authenticate, how to shape the
// request, and how to read the response. The grounded prompt is identical for
// all — only the transport differs.
// ---------------------------------------------------------------------------
const MAX_TOKENS = 700
const TEMPERATURE = 0.3

export const PROVIDERS = {
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    endpoint: 'api.anthropic.com',
    keyPrefix: 'sk-ant-',
    placeholder: 'sk-ant-…',
    keyHint: 'Anthropic keys usually start with “sk-ant-”.',
    models: [
      { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6 — balanced (recommended)' },
      { id: 'claude-opus-4-7', label: 'Claude Opus 4.7 — highest quality' },
      { id: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5 — fastest' },
    ],
    request({ apiKey, model, system, user }) {
      return {
        url: 'https://api.anthropic.com/v1/messages',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: {
          model,
          max_tokens: MAX_TOKENS,
          temperature: TEMPERATURE,
          system,
          messages: [{ role: 'user', content: user }],
        },
      }
    },
    extract(data) {
      if (!data || !Array.isArray(data.content)) return ''
      return data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim()
    },
  },

  openai: {
    id: 'openai',
    label: 'OpenAI',
    endpoint: 'api.openai.com',
    keyPrefix: 'sk-',
    placeholder: 'sk-…',
    keyHint: 'OpenAI keys usually start with “sk-”.',
    models: [
      { id: 'gpt-4o', label: 'GPT-4o — balanced (recommended)' },
      { id: 'gpt-4o-mini', label: 'GPT-4o mini — fastest' },
      { id: 'gpt-4.1', label: 'GPT-4.1 — highest quality' },
    ],
    request({ apiKey, model, system, user }) {
      return {
        url: 'https://api.openai.com/v1/chat/completions',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${apiKey}`,
        },
        body: {
          model,
          max_tokens: MAX_TOKENS,
          temperature: TEMPERATURE,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        },
      }
    },
    extract: extractOpenAiChat,
  },

  groq: {
    id: 'groq',
    label: 'Groq',
    endpoint: 'api.groq.com',
    keyPrefix: 'gsk_',
    placeholder: 'gsk_…',
    keyHint: 'Groq keys usually start with “gsk_”.',
    models: [
      { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B — balanced (recommended)' },
      { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B — fastest' },
      { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B — highest quality' },
    ],
    request({ apiKey, model, system, user }) {
      return {
        url: 'https://api.groq.com/openai/v1/chat/completions',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${apiKey}`,
        },
        body: {
          model,
          max_tokens: MAX_TOKENS,
          temperature: TEMPERATURE,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        },
      }
    },
    extract: extractOpenAiChat,
  },

  google: {
    id: 'google',
    label: 'Google (Gemini)',
    endpoint: 'generativelanguage.googleapis.com',
    keyPrefix: 'AIza',
    placeholder: 'AIza…',
    keyHint: 'Google AI Studio keys usually start with “AIza”.',
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash — balanced (recommended)' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro — highest quality' },
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash — fastest' },
    ],
    request({ apiKey, model, system, user }) {
      return {
        url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: {
          system_instruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { temperature: TEMPERATURE, maxOutputTokens: MAX_TOKENS },
        },
      }
    },
    extract(data) {
      const parts = data?.candidates?.[0]?.content?.parts
      if (!Array.isArray(parts)) return ''
      return parts.map((p) => p.text || '').join('\n').trim()
    },
  },
}

export const PROVIDER_LIST = Object.values(PROVIDERS)
export const DEFAULT_PROVIDER = 'anthropic'

function extractOpenAiChat(data) {
  return (data?.choices?.[0]?.message?.content || '').trim()
}

export function getProvider(id) {
  return PROVIDERS[id] || PROVIDERS[DEFAULT_PROVIDER]
}

export function defaultModelFor(providerId) {
  return getProvider(providerId).models[0].id
}

export function getModelLabel(providerId, modelId) {
  const p = getProvider(providerId)
  return (p.models.find((m) => m.id === modelId) || {}).label || modelId
}

function friendlyError(status, body, providerLabel) {
  const apiMsg = body?.error?.message || body?.error?.[0]?.message || body?.message
  if (status === 401) return `${providerLabel} rejected the API key (401). Check the key and try again.`
  if (status === 403) return `${providerLabel} denied access (403). This key may lack permission for this model.`
  if (status === 404) return `Model not found at ${providerLabel} (404). Try a different model.`
  if (status === 429) return `Rate limited by ${providerLabel} (429). Wait a moment and retry.`
  if (status >= 500) return `${providerLabel} had a server error (${status}). Try again shortly.`
  // Google often returns 400 with API_KEY_INVALID for a bad key.
  if (status === 400 && apiMsg && /api[\s_-]?key/i.test(apiMsg))
    return `${providerLabel} rejected the API key. Check the key and try again.`
  return apiMsg ? `Request to ${providerLabel} failed (${status}): ${apiMsg}` : `Request to ${providerLabel} failed (${status}).`
}

// Direct browser call to the selected provider. The key never goes elsewhere.
export async function narrate({ provider, apiKey, model, account, analysis, signal }) {
  const p = getProvider(provider)
  const facts = buildGroundingFacts(account, analysis)
  const { url, headers, body } = p.request({
    apiKey,
    model: model || p.models[0].id,
    system: SYSTEM_PROMPT,
    user: buildUserPrompt(facts),
  })

  let res
  try {
    res = await fetch(url, { method: 'POST', signal, headers, body: JSON.stringify(body) })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new Error(`Could not reach ${p.endpoint} — check your connection.`)
  }

  if (!res.ok) {
    let errBody = null
    try {
      errBody = await res.json()
    } catch {
      /* non-JSON error body */
    }
    throw new Error(friendlyError(res.status, errBody, p.label))
  }

  const data = await res.json()
  const text = p.extract(data)
  if (!text) throw new Error(`${p.label} returned an empty response. Try again.`)
  return text
}
