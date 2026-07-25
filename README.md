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
