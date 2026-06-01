// Generic renderer: builds the whole page from the `content` object in content.js.
// Swap content.js for a different product block and this same file renders its page.
import { ORG, content as c } from "./content.js";

const HOMEPAGE = "https://labs.aonamitech.com";
const ALL_PRODUCTS = "https://labs.aonamitech.com";
const ORG_URL = `https://github.com/${ORG}`;

// ---- inline SVG icons (viewBox 0 0 24 24, stroke currentColor) --------------
const icons = {
  wave: `<svg class="mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.2"/><path d="M4 13c2-3 4-3 6 0s4 3 6 0"/></svg>`,
  github: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.2.8-.5v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 5 18.3 5.3 18.3 5.3c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.5-2.7 5.5-5.3 5.8.4.4.8 1.1.8 2.2v3.3c0 .3.2.6.8.5 4.6-1.5 7.9-5.8 7.9-10.9C23.5 5.7 18.3.5 12 .5z"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>`,
  star: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 18.6 6.1 21.3l1.2-6.6L2.5 9.5l6.6-.9L12 2.5z"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>`,
  chevron: `<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`,
  repo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h11a2 2 0 0 1 2 2v15.5a.5.5 0 0 1-.5.5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M5 17.5A2 2 0 0 1 7 16h12"/></svg>`,
};

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

// ---- derived values ---------------------------------------------------------
const githubUrl = c.githubUrl || `https://github.com/${ORG}/${c.slug}`;
const accessUrl = c.primaryCta && c.primaryCta.url ? c.primaryCta.url : null;
const accessLabel = (c.primaryCta && c.primaryCta.label) || "Access";
const initial = (c.name || "A").trim().charAt(0).toUpperCase();

function statusPill() {
  if (c.status === "in-progress")
    return `<span class="status-pill"><span class="status-dot amber"></span>In progress</span>`;
  if (c.status === "featured")
    return `<span class="status-pill">${icons.star}Featured release</span>`;
  return `<span class="status-pill"><span class="status-dot green pulse"></span>Live</span>`;
}

// Access + GitHub button pair (used in hero and closing band)
function buttonRow() {
  const access = accessUrl
    ? `<a class="btn btn-access" href="${esc(accessUrl)}" target="_blank" rel="noopener">${esc(accessLabel)} ${icons.arrow}</a>`
    : `<button class="btn btn-disabled" aria-disabled="true" disabled>Coming soon</button>`;
  const gh = `<a class="btn btn-github-dark" href="${esc(githubUrl)}" target="_blank" rel="noopener">${icons.github}Star on GitHub ${icons.star}</a>`;
  return `<div class="btn-row">${access}${gh}</div>`;
}

// ---- sections ---------------------------------------------------------------
function topbar() {
  return `
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="${HOMEPAGE}" aria-label="Aonami Labs home">
        ${icons.wave}<span class="brand-name">Aonami Labs</span>
      </a>
      <span class="topbar-spacer"></span>
      <nav class="topbar-links" aria-label="Primary">
        <a href="${ALL_PRODUCTS}">${icons.arrowLeft}<span class="label-full">All products</span></a>
        <a href="${esc(githubUrl)}" target="_blank" rel="noopener">${icons.github}<span class="label-full">GitHub</span></a>
      </nav>
    </div>
  </header>`;
}

function hero() {
  const bg = c.image
    ? `<img class="hero-bg-img" src="public/${esc(c.image)}" alt="" loading="eager" /><div class="hero-scrim"></div>`
    : `<div class="hero-bg"></div><div class="hero-initial" aria-hidden="true">${esc(initial)}</div>`;
  const tags = (c.tags || [])
    .map((t) => `<span class="hero-tag">${esc(t)}</span>`)
    .join("");
  return `
  <div class="hero-wrap">
    <section class="hero" id="main">
      ${bg}
      ${statusPill()}
      <h1>${esc(c.hero.tagline)}</h1>
      <div class="repo">${icons.repo}${esc(c.repo)}</div>
      <p class="subhead">${esc(c.hero.subhead)}</p>
      ${buttonRow()}
      ${tags ? `<div class="hero-tags">${tags}</div>` : ""}
    </section>
  </div>`;
}

function problem() {
  return `
  <section class="problem">
    <div class="container">
      <p class="eyebrow">Why</p>
      <h2>${esc(c.problem)}</h2>
    </div>
  </section>`;
}

function how() {
  const cards = (c.how || [])
    .map(
      (s) => `
      <div class="step-card">
        <div class="step-num mono">${esc(s.step)}</div>
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.text)}</p>
      </div>`
    )
    .join("");
  return `
  <section class="how">
    <div class="container">
      <p class="eyebrow">How it works</p>
      <div class="how-grid">${cards}</div>
    </div>
  </section>`;
}

function features() {
  const items = (c.features || [])
    .map(
      (f) => `
      <div class="feature">
        <span class="check">${icons.check}</span>
        <div>
          <h3>${esc(f.title)}</h3>
          <p>${esc(f.text)}</p>
        </div>
      </div>`
    )
    .join("");
  return `
  <section class="features">
    <div class="container">
      <p class="eyebrow">Features</p>
      <div class="features-grid">${items}</div>
    </div>
  </section>`;
}

function audience() {
  return `
  <div class="audience-band">
    <div class="container">
      <div class="audience-inner">
        <p class="eyebrow">Who it's for</p>
        <p>${esc(c.audience)}</p>
      </div>
    </div>
  </div>`;
}

function trust() {
  // Last bullet flagged as the product-specific honest note.
  const list = (c.trust || [])
    .map((t, i) => {
      const isNote = /verify|doesn't|not |synthetic|advice|decode/i.test(t) && i >= (c.trust.length - 2);
      return `<span class="trust-chip${isNote ? " note" : ""}">${icons.check}${esc(t)}</span>`;
    })
    .join("");
  return `
  <section class="trust section-tight">
    <div class="container">
      <p class="eyebrow">Open &amp; honest</p>
      <div class="trust-list">${list}</div>
    </div>
  </section>`;
}

function ctaBand() {
  const title = (c.cta && c.cta.title) || `Try ${c.name}.`;
  const text = (c.cta && c.cta.text) || "";
  return `
  <div class="cta-band-wrap">
    <div class="cta-band">
      <h2>${esc(title)}</h2>
      ${text ? `<p>${esc(text)}</p>` : ""}
      ${buttonRow()}
    </div>
  </div>`;
}

function faq() {
  const items = (c.faqs || [])
    .map(
      (f, i) => `
      <div class="faq-item${i === 0 ? " open" : ""}" data-faq>
        <button class="faq-q" aria-expanded="${i === 0 ? "true" : "false"}">
          <span>${esc(f.q)}</span>${icons.chevron}
        </button>
        <div class="faq-a"><div class="faq-a-inner">${esc(f.a)}</div></div>
      </div>`
    )
    .join("");
  return `
  <section class="faq">
    <div class="container">
      <p class="eyebrow">FAQ</p>
      <div class="faq-list">${items}</div>
    </div>
  </section>`;
}

function footer() {
  const note = c.footerNote || "Verify all figures against source.";
  return `
  <footer class="footer">
    <div class="container footer-inner">
      <div>
        <div class="footer-brand">${icons.wave}<span class="brand-name">Aonami Labs</span></div>
        <p>Small, honest, open-source tools. Utility-first, trust-first — never decorative.</p>
      </div>
      <nav class="footer-links" aria-label="Footer">
        <a href="${HOMEPAGE}">Labs home</a>
        <a href="${ORG_URL}" target="_blank" rel="noopener">GitHub org</a>
        <a href="https://aonamitech.com" target="_blank" rel="noopener">aonamitech.com</a>
        <a href="${esc(githubUrl)}/blob/main/LICENSE" target="_blank" rel="noopener">MIT License</a>
      </nav>
      <div class="footer-legal">© ${new Date().getFullYear()} Aonami Labs · ${esc(c.name)} is MIT-licensed · ${esc(note)}</div>
    </div>
  </footer>`;
}

// ---- mount + behaviour ------------------------------------------------------
document.title = `${c.name} · Aonami Labs`;

document.getElementById("app").innerHTML = [
  topbar(),
  hero(),
  problem(),
  how(),
  features(),
  audience(),
  trust(),
  ctaBand(),
  faq(),
  footer(),
].join("\n");

// Accordion: expand/collapse, keyboard-operable (native <button>).
document.querySelectorAll("[data-faq]").forEach((item) => {
  const btn = item.querySelector(".faq-q");
  const panel = item.querySelector(".faq-a");
  const setOpen = (open) => {
    item.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    panel.style.maxHeight = open ? panel.scrollHeight + "px" : "0px";
  };
  // initialise first-open panel height
  if (item.classList.contains("open")) {
    requestAnimationFrame(() => (panel.style.maxHeight = panel.scrollHeight + "px"));
  }
  btn.addEventListener("click", () => setOpen(!item.classList.contains("open")));
});

// Keep open panels sized correctly on resize.
window.addEventListener("resize", () => {
  document.querySelectorAll("[data-faq].open .faq-a").forEach((p) => {
    p.style.maxHeight = p.scrollHeight + "px";
  });
});
