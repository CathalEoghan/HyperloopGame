# End-to-end tests

These tests play the real game in a browser with [Playwright](https://playwright.dev): they start a new game, connect
a city, build a development, schedule a loop, buy from the Shop, change settings, and open every page and the main
popups, failing if anything goes wrong or the page throws an error.

## Running them

From `hyperloop-ui`:

```
npm install
npx playwright install chromium   # once, to download the test browser
npm run test:e2e
```

The tests start the game's own dev server on port 5199 (or use one already running there), so nothing else needs to
be open. A run takes a few minutes: the 3D globe is slow to start in a test browser.

Useful options:

```
npm run test:e2e -- e2e/shop.spec.js     # one file
npm run test:e2e -- --headed             # watch the browser
npx playwright show-trace test-results/<test>/trace.zip   # step through a failed test
```

## How they work

- `global-setup.js` plays the opening screens once (terminal name, home city, manager name) and keeps the new game's
  browser storage in `e2e/.state/` (not committed). Every test starts from that game.
- `helpers.js` has the shared steps: `seedSave` changes the saved game before it loads (more cash, extra cities, a
  higher rank), `enterGame` loads it and clears any popups, and `openTab` opens a page from the bottom tabs. Each
  test fails if the page throws an error.
- The tests use the 2K globe pictures, which load much faster than the 8K and 16K ones.

| File | What it checks |
| --- | --- |
| `new-game.spec.js` | A new game starts with the chosen name, home city and manager |
| `cities.spec.js` | Connecting a city spends cash, starts building it and survives a reload; one you can't afford is refused |
| `development.spec.js` | Building a development spends cash and starts its construction |
| `board.spec.js` | A newly connected city is scheduled from its prompt, taken off the timetable and put back |
| `shop.spec.js` | Buying a theme equips it and recolours the game; a bundle gets every piece; the bundle preview and Escape |
| `settings.spec.js` | Reduce Motion stays on after a reload; Delete Save asks first, then starts a new game |
| `pages.spec.js` | Every page and the main popups open without errors or sideways scrolling, at desktop and tablet size |
