# Lunchbox

A party game for one phone that gets passed around. Everyone writes cards, the cards go in the lunchbox, and teams race to guess them over three rounds: describe it, one word, act it out.

**Open it:** https://jaspertwigg.github.io/Lunchbox/

## Adding it to your phone

- **iPhone (Safari):** open the link, tap **Share → Add to Home Screen**.
- **Android (Chrome):** open the link, tap **⋮ → Add to Home screen / Install app**.

It then opens like a normal app and works without internet.

## Sharing it

Tap **Share the app** on the first screen to send someone the link. They get their own empty copy. Your players, cards and scores stay on your phone.

## For developers

Plain HTML, CSS and JavaScript with no build step. The `app/` folder is published to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

- `app/game.js`: the rules, with no page code
- `app/app.js`: the screens, timer and sound
- `test/game.test.js`: tests for the rules, run with `npm test` (needs Node 18 or newer)

The game in progress is kept in `localStorage`. Bump `CACHE` in `app/sw.js` when the asset list changes.
