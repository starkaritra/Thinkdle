# Open Question

A daily research thinking problem. Plain HTML, CSS and JavaScript. No build step.

## Try it on your computer
    python3 -m http.server
Then open http://localhost:8000. Opening index.html directly will not work.

## Put it online (GitHub Pages)
1. Create a public repository and upload everything in this folder.
2. Settings > Pages > Deploy from a branch > main, root.

## Weekly refresh
1. Run `weekly-problemset-prompt.md`.
2. Save the result as `data/problems-YYYY-MM-DD.json`, where the date is that week's Monday.
3. Upload it. No other file needs editing.

## Good to know
- `data/problems-2026-12-28.json` holds three samples. Delete it whenever you like.
- Answers, hints and streaks stay in each person's browser.
- Answers are inside the public JSON file, so a determined person can read them early.
- A broken file is skipped and the site says what is wrong with it.
- Set `REPO_URL` at the top of `app.js` to collect "This looks wrong" reports as GitHub issues.
- Fonts and maths rendering load from the jsDelivr CDN.
