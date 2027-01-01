# Lunchbox

A party game for one phone that gets passed around. Everyone writes cards, the cards go in the lunchbox, and teams race to guess them over three rounds: describe it, one word, act it out.

## Run it

Open `index.html` in a browser. There is nothing to install or build.

To put it online, turn on GitHub Pages for the repository, or upload the files to any web host.

## Files

- `index.html`: the page
- `style.css`: how it looks
- `game.js`: the rules, with no page code
- `app.js`: the screens, timer and sound
- `test/game.test.js`: tests for the rules, run with `npm test` (needs Node 18 or newer)

The game in progress is saved in the browser, so a refresh doesn't lose it.
