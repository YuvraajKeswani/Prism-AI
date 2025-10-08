# Synapse Squad — Prototype Website

This is a polished, single-repository prototype for *Synapse Squad* — an AI-powered mental health companion demonstration.

## What's included
- `index.html` — Main single-page prototype with sections (Home, How it works, Features, Diary, Contact).
- `styles.css` — Clean, responsive styling.
- `app.js` — Front-end JavaScript: on-device sentiment heuristics, localStorage diary, Chart.js charting.
- `synapse_diary.json` — (not included) exported diary example if you choose to export.

## Features
- Text and optional voice mood check-in (Web Speech API).
- On-device mood analysis (words-based heuristic) — no data leaves your browser.
- Personalized coping suggestions and emergency detection.
- Mood diary saved in `localStorage` with export and clear options.
- Interactive trend chart using Chart.js.

## How to run locally
1. Download the project folder and open `index.html` in a modern browser (Chrome, Edge, Firefox).
   - For voice input use Chrome/Edge on desktop or supported mobile.
2. No server is required — the app runs purely client-side.

## Deploy
- To deploy on GitHub Pages:
  1. Create a new repository and push the files.
  2. In repository Settings → Pages, choose `main` branch and root folder.
  3. Save — your site will be published (GitHub Pages typically publishes within minutes).

## Production notes
This is a prototype only:
- Replace the simplistic word-count sentiment logic with validated ML models if going to production.
- Add clinical oversight and professional helpline integrations.
- Use secure back-end and encryption if storing user data on servers.

---

Made for a school/college prototype by **Yuvraaj**.
