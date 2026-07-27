# Brazil 2026 Plan — Family Travel Site

A map-led travel diary for the Lew family's Brazil trip (Jul 10–22, 2026).
This folder is the itinerary and planning website. Serve it over HTTP for the JSON data and map tiles to load:

```text
python -m http.server 8000
```

## Published ✅

Live at **https://evanmlew.github.io/brazil26/** — repo: **github.com/evanmlew/brazil26** (public, Pages from `main` / root).

To update: re-upload changed files to the repo (repo page → Add file → Upload files) — Pages redeploys in ~1 minute.

## Pages
- `index.html` — the interactive route diary with MapLibre map, story cards, and wildlife layer.
- `styles.css` — responsive visual system and map marker styles.
- `app.js` — JSON loading, story/map synchronization, layer controls, and wildlife filters.
- `data/trip.json` — editable itinerary and wildlife content.
- `data/photo-catalog.json` — generated technical metadata for exported photos.
- `data/photo-edits.json` — durable editorial overlay for titles, captions, subjects, and featured selections.
- `photo-review.html` — local browser-based photo review and editing tool.
- `sao-paulo-walk.html` — a standalone, shareable **São Paulo afternoon walking guide** (MASP → Trianon → Oscar Freire) with photos + a one-tap Google Maps route. Lives at **https://evanmlew.github.io/brazil26/sao-paulo-walk.html** and is linked from the São Paulo (Day 02) card on the home page.

## Notes
- Most photos ship locally in `assets/` (from the Jacada e-travel guide + Wikimedia Commons wildlife shots already in this project).
- Six landmark photos (Christ the Redeemer, Selarón Steps, Carnival, Copacabana, Pantanal, Alta Floresta sunset) hotlink from Wikimedia Commons, each with a local fallback if the link ever breaks.
- The map uses MapLibre GL JS from unpkg and OpenFreeMap tiles; it needs network access when previewing.
- No confirmation numbers, phone numbers, or costs are on the site — it's safe to share publicly.

## Photo workflow

Keep the Lightroom export folder private in `..\Brazil 2026 Journal\photos`. Rebuild the technical catalog after each export:

```powershell
python scripts\build_photo_catalog.py `
  "..\Brazil 2026 Journal\photos" `
  data\photo-catalog.json
```

Start the local server from this folder, then open `http://localhost:8000/photo-review.html`:

```powershell
python -m http.server 8000
```

Choose the exported photo folder in the review page, enter captions and subjects, use the up/down buttons to change photo order, and download `photo-edits.json`. Replace `data\photo-edits.json` with that downloaded file. The generated catalog remains disposable; the editorial overlay is the durable source for writing.
