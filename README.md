# Hyperloop Empire

An idle strategy game in the browser. You run a hyperloop terminal: connect cities around the world, build up the
terminal with shops and services, schedule the day's departures across 30 gates, and grow from a single home city
into a global network.

**[Play it live](https://hyperloop-game.vercel.app)**: it runs in the browser, best on a desktop or laptop.

![The home screen: the globe with connected routes, and the Active Loops panel](docs/screenshots/home.jpg)

## What's in it

- **400 cities** to connect, each with its own photo, flag, fact and loop code, shown on a 3D globe that lights up
  the night side of the Earth in real time.
- **230+ developments and 170+ upgrades** to build in the terminal (cafés, shops, hotels, advertising campaigns,
  infrastructure), each adding to income.
- **A real-time income engine** combining dozens of bonuses (development category and count, continents and line
  levels, time of day, weekday or weekend, season, holidays, Reputation, prestige perks, how busy the terminal is)
  into one payout per second, with offline earnings while you're away.
- **A departure scheduler**: a timetable across 30 gates, where a gate can't be reused for 30 minutes and a loop
  number can't be reused until its loop is back. Loops can be delayed, and delayed passengers are compensated.
- **Hyper-Link**, an in-game social feed whose posts are written from what's happening in your game, plus emails,
  141 achievements, ranks, prestige and a Shop of cosmetic themes.
- **Settings**: Reduce Motion (starting out matching the computer's own setting), sound, browser notifications,
  globe quality from 2K to 16K, live cloud cover from a satellite picture, miles or kilometres, 12- or 24-hour time,
  and save export and import.

![The Shop's Bundles tab](docs/screenshots/shop.jpg)

## How it's built

**Tech:** React 19, JavaScript, Three.js (WebGL), Vite, Playwright. Hosted on Vercel.

The game rules live outside the React code, in plain JavaScript managers; the React app draws the game and calls
into them.

| Folder | What's in it |
| --- | --- |
| `Managers/` | The game logic, one manager per concern: `EconomyManager` (income and bonuses), `ProgressionManager`, `ConstructionManager`, `TimeManager`, `RankManager`, `PrestigeManager`, `AchievementManager`, and `SaveManager` (saving, loading, export and import) |
| `CityManager/`, `DevelopmentManager/`, `UpgradeManager/` | The content: one file per city, plus the developments and upgrades |
| `hyperloop-ui/src/` | The React app: `pages/` (Home, Cities, Development, Progress, Prestige, Settings), `components/` (popups, Shop, Terminal Board, Hyper-Link, emails), `utils/` (scheduler, Hyper-Link and email engines, sound, search), `data/` |
| `hyperloop-ui/e2e/` | The Playwright end-to-end tests |
| `tools/`, `hyperloop-ui/*.cjs` | One-off scripts for preparing images (thumbnails, compression, flags) |

A few of the more involved parts:

- **Income:** `Managers/EconomyManager/EconomyManager.js` works out the per-second payout from every bonus source
  at once, so the number shown in the top bar, the Work button and the offline earnings all agree.
- **Scheduling:** `hyperloop-ui/src/utils/loops.js` and `timetable.js` place departures on the 30 gates, avoid gate
  and loop-number clashes, and add delays.
- **The globe:** `hyperloop-ui/src/pages/HomePage.jsx` uses Three.js, with a shader that blends daytime and
  night-time Earth images by the real position of the sun, a cloud layer, and the routes drawn as arcs. It picks a
  texture size the computer can handle.
- **Saves:** `Managers/SaveManager.js` keeps the game in the browser's storage and checks each saved value when it
  loads, so a damaged or hand-edited value can't break the game. Exported saves carry a checksum, which is checked
  again on import.

## Running it locally

You need [Node.js](https://nodejs.org) 20.19 or later.

```
cd hyperloop-ui
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173). `npm run build` makes the production build in
`hyperloop-ui/dist`.

## Tests

The Playwright tests play the real game in a browser: they start a new game, connect a city, build a development,
schedule a loop, buy from the Shop, change settings, and open every page and the main popups at desktop and tablet
size.

```
cd hyperloop-ui
npx playwright install chromium   # once
npm run test:e2e
```

[`hyperloop-ui/e2e/README.md`](hyperloop-ui/e2e/README.md) explains how they work. `npm run lint` runs ESLint.

## Credits

The photos, icons and sounds come from Pexels, Wikimedia Commons, Pixabay, Flaticon, Freesound and other
free-to-use sources, each credited in [`CREDITS.txt`](CREDITS.txt).
