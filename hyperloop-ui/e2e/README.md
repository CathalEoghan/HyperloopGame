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
| `settings.spec.js` | Reduce Motion stays on after a reload; Delete Save asks first, then starts a new game; Import names the file's terminal and waits for "Replace my game" |
| `pages.spec.js` | Every page and the main popups open without errors or sideways scrolling, at desktop and tablet size |
| `global-events.spec.js` | The Global Events popup lists every event with Close in view and a row goes to the city on the globe; an event in a connected city shows on the top bar badge (which goes once the popup has been opened), the popup, the city's card and its own popup |
| `press-conference.spec.js` | The press conference's Reputation stays off the counter until the Daily Bonus is collected |
| `top-bar.spec.js` | The top bar's buttons don't run into each other or Work, and nothing scrolls sideways, from 1024 to 1920 wide |

## Unit tests

Logic that doesn't need a browser is tested with [Vitest](https://vitest.dev) in a couple of seconds: `npm test` (or
`npm run test:watch` to re-run on every change). The tests sit beside the code as `*.test.js`:

| File | What it checks |
| --- | --- |
| `src/utils/globalEvents.test.js` | Always 25 Global Events, never two in one city, a boost at most twice at once (a Papal Visit once) and a cut any number of times, about half and half; 24-48 hours long; the same for every player however the schedule was worked out; past events known for offline pay; the wording of effects and time left |
| `src/utils/globalEventsEconomy.test.js` | An event multiplies only its own city's income; the home terminal earns nothing from one; offline time is paid at the events that were on; what events add and take away (live and offline) for the lifetime totals; the Global Events achievements; the feature opens at Rank 18 and stays open after a retire |
| `src/utils/saveCarryOver.test.js` | What Global Events store survives a retire and an imported save, and is cleared for a new game |
| `src/utils/pressPreload.test.js` | Today's press conference is picked ahead of time without ever replacing one under way or finished, and is picked again if the distance unit changed before it started |
| `src/utils/formatters.test.js` | Balances, per-hour figures and abbreviated amounts never show "-0" or "NaN" |
