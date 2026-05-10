# Hyrox Trainer

A static, mobile-friendly web app to plan and track daily workouts as you prepare for a [Hyrox](https://www.hyrox.com) race. Built for beginners who want a structured plan, a calendar to look ahead, and a simple log to look back on.

- **Calendar** — month view of planned workouts; click any day to add or edit one.
- **Today** — your planned workout, a streak counter, and a 7-day lookahead.
- **Library** — every Hyrox station + a starter exercise library (upper / lower / cardio / core / mobility / hyrox-specific) with stick-figure illustrations and coaching cues.
- **Records** — auto-tracked PRs (heaviest weight, longest distance, fastest time) with a small bar chart per exercise.
- **Settings** — units (kg/lbs), division (Open/Pro), gender (default station weights), race date, week start day, and per-station overrides. Three built-in templates: Beginner 8wk, Intermediate 8wk, Race-Week taper.
- **Local-first** — all data stays in your browser via `localStorage`. Export/Import JSON to back up or move between devices.
- **Admin mode** — a toggle in Settings reveals fields to paste image / video URLs (e.g. YouTube) per exercise/station, which then render in detail views.

## Run locally

This is a static site — no build step.

```bash
# from the repo root
python3 -m http.server 8080
# open http://localhost:8080
```

Or just open `index.html` directly in a browser (everything works from the `file://` protocol too).

## Deploy to GitHub Pages

1. Push the contents of this folder to a GitHub repo (e.g. `hyrox-trainer`).
2. In the repo, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **Deploy from a branch**.
4. Branch: `main` (or whichever you pushed to), folder: `/ (root)`. Save.
5. After ~1 minute, your site is live at `https://<your-username>.github.io/hyrox-trainer/`.

That's it. No backend, no auth, no build pipeline.

## Project structure

```
index.html             — single page shell + tabs + modal/toast hosts
assets/
  styles.css           — dark/light auto theme, cards, calendar, modal
  data.js              — Hyrox stations, exercise library, training templates (edit me!)
  svg.js               — stick-figure SVG illustrations for each station
  app.js               — state, routing, all views, persistence, export/import
README.md
```

## Configurability

Most things are configurable from inside the app (Settings tab). Everything else lives in `assets/data.js`:

- **Hyrox station weights / distances / reps** — defaults per division+gender variant. **Verify against the current Hyrox rulebook**; the values shipped here are best-effort and meant to be proof-read by you.
- **Exercise library** — add or remove exercises. Each exercise has `id`, `name`, `category`, `desc`, `defaults`.
- **Templates** — `beginner-8wk`, `intermediate-8wk`, `race-week`. Add your own by writing a `build()` function that returns an array of weeks (each week is an array of 7 workout objects).

To add a new exercise illustration: append a key to `SVG` in `assets/svg.js` keyed by the exercise `id`, value is an SVG string (use the helper functions for stick figures).

## Known limitations / scope

- No video demos baked in — too far out of scope for a static app. Admin mode lets you paste YouTube/MP4 URLs per exercise.
- Stick figures are intentionally minimal — purpose-built to communicate the movement, not to look good in an art portfolio.
- No multi-user accounts. If multiple people use the same browser they'll share data; each person should use a separate browser profile or device.
- Hyrox weights/distances should be **proof-read against the official rulebook** (specifically wall ball weight, sled load by division/gender, and farmers carry kettlebell weight). Adjust in `assets/data.js` or via Settings → Station overrides.

## License

MIT — do whatever you want.
