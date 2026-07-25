# TerraCore — Pitch Deck & TC-SEN Study

Two self-contained artifacts, one design system (`#248A5C` accent, SF Pro / Inter,
thin charcoal line art, numbers as heroes):

- **`index.html`** — a presentation-grade **16:9 slide deck** for the live pitch.
- **`tc-sen.html`** — an interactive Apple-style **field-node study** (16 parts, explode / isolate).

No build step. Three.js + GSAP load from CDN on the study page.

## Present the deck

```bash
cd terracore-pitch
python3 -m http.server 8000
# open http://localhost:8000
```

- **← / →** (or Space) — previous / next slide
- **F** — toggle fullscreen
- **P** — print / export to PDF
- **Home / End** — first / last slide
- Deep-link: `index.html#5`

## TC-SEN interactive study

Open `http://localhost:8000/tc-sen.html`.

- **Assemble / Explode / Reset** — bottom dock
- **Numbers 01–16** — left rail selects a part (detail on the right; stage stays clear)
- Drag to orbit · click the mesh to isolate

Both pages use the **same 16-part BOM**.

## Export to PDF

1. Open the deck, press **P** (or Cmd/Ctrl-P).
2. **Layout: Landscape**, **Margins: None**, **Background graphics: On**.
3. Paper size ~ 13.33 × 7.5 in (16:9).

## Visual system

- Photoreal cinematic renders in `assets/` for atmosphere
- Hand-built SVG for technical diagrams (BOM, data path, loop)
- Interactive WebGL for the product study

## Ask (lean pilot)

Target **~$10K** (range **$5K–$15K**) for a measured field pilot — hardware kit, firmware, verification pipeline, and farmer/buyer proof surfaces.

## Published site

- **Live (GitHub Pages):** https://muhunga123.github.io/terracore-pitch/
- **Deck:** https://muhunga123.github.io/terracore-pitch/
- **TC-SEN study:** https://muhunga123.github.io/terracore-pitch/tc-sen.html
- **Source repo:** https://github.com/Muhunga123/terracore-pitch

The pitch deck copy references `terracore-demo.vercel.app`. That hostname is on Vercel but not yet wired to this project (CLI login failed here). To match the deck branding:

1. Sign in at [vercel.com](https://vercel.com) and **Add New → Project**.
2. Import `Muhunga123/terracore-pitch` from GitHub (no build command; output is the repo root).
3. Set the project name to **`terracore-demo`** so production is `https://terracore-demo.vercel.app`.
4. Deploy. `vercel.json` in the repo sets asset caching; `/tc-sen.html` is served as a static file.

### Redeploy GitHub Pages

Push to `main`; Pages serves from the branch root automatically.

```bash
git push origin main
```

### Redeploy via Vercel CLI (optional)

```bash
cd terracore-pitch
npx vercel login
npx vercel --prod
```

