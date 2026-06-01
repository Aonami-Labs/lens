// Edit this file to change everything on the page. No build step — refresh to see changes.
export const ORG = "Aonami-labs";

export const content = {
  slug: "lens",
  name: "Lens",
  status: "live", // "live" | "in-progress" | "featured"
  tags: ["Cashflow analysis", "Underwriting", "Deterministic engine", "BYOK", "Runs locally"],
  repo: "Aonami-labs/lens",

  hero: {
    tagline: "Read the statement. Score the cashflow.",
    subhead:
      "Lens turns an Account Aggregator deposit statement into a transparent cashflow and underwriting read — income, obligations, surplus, risk flags, and a 0–100 score. A rule-based engine computes every figure; the model only narrates.",
  },

  // The ACCESS button. Swap this URL for your deployed instance.
  // Set url to null to render a disabled "Coming soon" button.
  // NOTE: assumed subdomain per the Aonami convention — change if the live URL differs.
  primaryCta: { label: "Launch the tool", url: "https://lens.aonamitech.com" },

  // The GITHUB button. Defaults to https://github.com/{ORG}/{slug} if omitted.
  githubUrl: "https://github.com/Aonami-labs/lens",

  problem:
    "An AA deposit statement is structured data, but reading it is still manual. Is the income regular? What are the real monthly obligations? Is there a thin buffer or a bounced mandate hiding in 200 rows? Answering that by hand is slow — and easy to get wrong.",

  how: [
    {
      step: "01",
      title: "Drop the statement",
      text: "A ReBIT deposit statement — XML or JSON, by file drop, picker, or paste. Raw Forge output pastes straight in. Everything is parsed locally in your browser.",
    },
    {
      step: "02",
      title: "The engine analyzes",
      text: "Deterministic rules detect income and its regularity, group recurring obligations, compute FOIR, surplus, savings rate and balance buffer, then raise evidence-backed risk flags — bounced mandates, OD usage, thin buffer, income gaps.",
    },
    {
      step: "03",
      title: "Score, narrate, export",
      text: "A 0–100 cashflow score from five published, weighted components, mapped to bands A–E. Bring your own key to have it explained in plain English, then export the analysis JSON or a copy-paste underwriting note.",
    },
  ],

  features: [
    {
      title: "The engine decides, the AI narrates",
      text: "Every number, flag, and score comes from a deterministic rule-based engine — no model in the scoring loop. The optional narration only explains what the engine already computed; it never recomputes or invents a figure.",
    },
    {
      title: "Auditable score, not a black box",
      text: "The 0–100 score is five weighted components — income regularity, FOIR health, surplus, buffer, clean record. The weights, FOIR thresholds, and flag rules are plain JavaScript you can read and change.",
    },
    {
      title: "Every flag carries its evidence",
      text: "Bounced mandates, negative balance, thin buffer, income gaps, volatile income — each risk flag links back to the exact transactions that triggered it. Nothing is asserted without a row to back it.",
    },
    {
      title: "Bring your own key, multi-provider",
      text: "Anthropic, OpenAI, Google or Groq. Your key is held in memory for the tab only, never written to disk, and sent to exactly one place — the provider you chose.",
    },
    {
      title: "Runs fully local & offline",
      text: "No backend, no telemetry, no upload. Statement data never leaves the tab. The engine, score, and flags all work with zero API key — narration is the only thing that makes a network call.",
    },
    {
      title: "Reads XML, JSON, and Forge output",
      text: "Ingests the ReBIT deposit FI schema directly and normalizes it to one internal model — byte-compatible with raw Forge output, so it pastes straight in.",
    },
  ],

  audience:
    "Built for lenders, underwriters and analysts doing first-pass cashflow checks — the read you'd otherwise assemble by hand from 200 rows.",

  trust: [
    "MIT licensed",
    "BYOK — keys never leave your browser",
    "Runs fully local & offline",
    "The engine decides, the AI only narrates",
    "Synthetic / test data only — not for real credit decisions without validation",
  ],

  faqs: [
    {
      q: "Does the AI compute the score?",
      a: "No. The cashflow score, every ratio, and every flag are computed by a deterministic, rule-based engine you can audit line by line. There is no model in the scoring loop. The optional narration receives a grounded facts block of the engine's figures and is instructed to explain them only — never to recompute or invent a number.",
    },
    {
      q: "What can I feed it?",
      a: "A ReBIT deposit financial-information statement — XML or JSON — by file drop, file picker, or paste. Raw Forge output works directly because the internal data model is byte-compatible with it.",
    },
    {
      q: "Where does my statement data go?",
      a: "Nowhere. Lens runs fully local and offline — no backend, no telemetry, no upload. Statement data never leaves your browser tab. The only network call is the optional AI narration, which goes directly from your browser to the provider you chose.",
    },
    {
      q: "Whose API key does the narration use?",
      a: "Yours. Pick Anthropic, OpenAI, Google or Groq and paste your key. It's held in memory for the tab only, never saved to disk, and sent to exactly one place — that provider's API. The engine, score, and flags all work with no key at all.",
    },
    {
      q: "Can I use this for real credit decisions?",
      a: "Not as-is. Lens is built for synthetic / test data and is a transparent analysis aid, not an underwriting authority. Validate it against your own data and policies first, and verify every line against the source statement.",
    },
  ],

  // Closing CTA band copy.
  cta: {
    title: "Read your first statement.",
    text: "Drop an AA deposit statement. Get a scored, explainable cashflow read back.",
  },

  // One-line note shown in the footer legal row.
  footerNote: "Computed locally from your statement — verify every figure against source.",

  // "hero.jpg" placed under /site/public, or null for the on-brand gradient fallback.
  image: null,
};
