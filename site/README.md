# Lens — product one-pager

The standalone marketing page for [Lens](https://github.com/Aonami-labs/lens), built to match the Aonami Labs homepage skin (light page, dark cinematic hero, editorial serif).

Static site — no build step, zero dependencies. Open `index.html` directly or serve the folder.

```bash
npx serve .          # then open the printed URL
# or just: open index.html
```

> Separate from the Lens app itself (the Vite app in the repo root). This folder is only the marketing page; the **Access** button launches the actual tool.

## Editing

Everything on the page comes from one object in **`content.js`**. Change the copy there and refresh — no rebuild.

- `primaryCta.url` — the **Access** button target. Set to `null` to render a disabled "Coming soon" button and flip the status pill to in-progress. _Currently assumes `https://lens.aonamitech.com` per the Aonami subdomain convention — update if the live URL differs._
- `githubUrl` — the **GitHub** button target (defaults to `https://github.com/{ORG}/{slug}`).
- `status` — `"live"` · `"in-progress"` · `"featured"`.
- `cta` — the closing band's `{ title, text }`.
- `footerNote` — the one-line honest note in the footer.
- `image` — put `hero.jpg` in `site/public/` and set `image: "hero.jpg"`, or leave `null` for the on-brand gradient fallback.

`main.js` renders all sections generically, so the same template + a different `content.js` produces any product's page.

## Files

| File | Purpose |
|---|---|
| `index.html` | Shell — loads fonts, styles, and `main.js` (ES module). |
| `styles.css` | All styling — Aonami Labs marketing tokens. |
| `main.js` | Generic renderer + inline SVG icons + FAQ accordion. |
| `content.js` | The single content object — **edit this**. |
| `public/` | Optional hero image lives here. |

## Deploy

Drop the folder on Vercel, Netlify, or GitHub Pages. Intended to live at the product subdomain, e.g. `lens.aonamitech.com`.

## License

MIT © Aonami Labs
