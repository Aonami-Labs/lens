# Lens — AA Statement → Cashflow & Underwriting Analyzer

> by **Aonami Labs**

Lens reads an Account Aggregator (AA) `deposit` financial-information statement and turns
it into a transparent cashflow read: detected income, recurring obligations, surplus,
risk flags, and a 0–100 cashflow score — all computed **locally in your browser**.

**The engine decides, the AI narrates.** Every number, flag, and score is produced by a
deterministic, rule-based engine you can audit line by line. There is no model in the
scoring loop. An optional bring-your-own-key layer explains the figures in plain English —
but it only narrates what the engine already computed, grounded in a facts block. It never
recomputes the score and never invents a number.

---

## Why it exists

The AA framework (ReBIT FI schema, championed by iSPIRT/Sahamati) lets a user share their
bank statement as structured data. The hard part is reading it: is the income regular? what
are the real monthly obligations? is there a thin buffer or a bounced mandate hiding in 200
rows? Lens answers those questions with an explainable engine instead of a black box.

## What it does

- **Ingests** a ReBIT `deposit` statement — **XML or JSON**, by file drop, file picker, or
  paste. Raw [Forge](../Forge) output pastes straight in; the internal data model is
  byte-compatible with it.
- **Analyzes** deterministically:
  - **Income** — detects salary/recurring credits, estimates monthly income (median of
    monthly totals), and rates regularity (stable / irregular / sparse) via coefficient of
    variation.
  - **Obligations** — groups recurring debits, separates loan EMIs from discretionary spend,
    and computes FOIR.
  - **Ratios** — FOIR, monthly surplus, savings rate, balance buffer (months of obligations
    covered).
  - **Risk flags** — bounced/returned mandates, negative balance / OD usage, thin buffer,
    income gaps, volatile income — each with the **evidence transactions** that triggered it.
  - **Cashflow score** — 0–100 from five published, weighted components (income regularity,
    FOIR health, surplus, buffer, clean record), mapped to bands A–E.
- **Exports** — analysis JSON and a copy-paste underwriting note.
- **Narrates (optional, BYOK)** — with your own key (Anthropic, OpenAI, Google, or Groq),
  explains the read in plain English. The model receives a grounded facts block of the
  engine's figures and is instructed to narrate only — never to recompute or invent a number.

## Run it

```bash
npm install
npm run dev      # http://localhost:5174
```

Click **Load sample** to analyze the bundled synthetic statement (two account holders), or
drop / paste your own ReBIT `deposit` XML or JSON.

```bash
npm run build    # production bundle in dist/
npm run preview  # serve the build locally
```

## How it works

```
parser.js   ReBIT XML / Forge JSON  →  one normalized internal account model
engine.js   normalized model        →  income, obligations, ratios, flags, monthly breakdown
score.js    analysis                →  0–100 score + band + per-component breakdown
components/ analysis                →  dashboard (KPIs, charts, panels, evidence, statement)
narrate.js  analysis + your key     →  grounded plain-English narration (BYOK: Anthropic / OpenAI / Google / Groq)
```

The score weights, FOIR thresholds, and flag rules all live in plain JavaScript in
`src/engine.js` and `src/score.js`. Read them. Change them. Nothing is hidden.

## Privacy

Lens runs **fully local and offline**. No backend, no telemetry, no upload. Statement data
never leaves the browser tab. The Phase-2 AI narration is bring-your-own-key and, when used,
calls only the provider you selected (Anthropic, OpenAI, Google, or Groq) directly from your
browser — the key is held in memory for the tab only and is never sent anywhere else.

## Disclaimer

Built for **synthetic / test data only — not for real credit decisions without validation.**
Lens is a transparent analysis aid, not an underwriting authority. Trust nothing; verify
every line against the source statement.

## License

MIT © 2026 Aonami Labs. See [LICENSE](LICENSE).
