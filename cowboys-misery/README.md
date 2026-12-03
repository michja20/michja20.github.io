# The Cowboys Misery Index

A static, fully sourced web app that measures how miserable it has been to be a Dallas Cowboys fan since 2000. It looks beyond win–loss record: blown leads, expectation vs. result, playoff heartbreak, droughts and false hope. It also compares the Cowboys with all 32 NFL fanbases and with NBA/MLB/NHL franchises.

Built for poidh bounty #1571: https://poidh.xyz/base/bounty/1571

## Run it
There's no build step and no dependencies. Open `index.html` in a browser, or serve the folder with any static host. The data is embedded in `js/data.js`, so the app works from `file://` and makes no network calls. Charts are hand-rolled SVG in vanilla JS (`js/app.js`).

## Sections
- **Hero**: 30 seasons without an NFC Championship Game, 4–10 playoff record since 2000, and more.
- **Season Timeline**: win% vs. expectation (prior-year win%), plus a stacked Season Misery Score.
- **Heartbreak Hall**: eight verified games ranked by a Heartbreak Score, each with a box-score link.
- **False Hope Ledger**: the six 12+-win seasons and how each one ended.
- **NFL Fan Misery Index**: all 32 teams, with adjustable weights, plus a Hope Gap scatter plot.
- **Cross-sport**: title droughts across 124 NFL/NBA/MLB/NHL teams, and finals reached by DFW neighbours since 1995.
- **Methodology and Sources**: every formula and every URL.

## Methodology (summary)
- **NFL Fan Misery Index** = weighted average of five inputs, each min–max scaled across the 32 teams: playoff futility `1 − playoff win%` (25%), Hope Gap `reg-season win% − playoff win%` (20%), conference-championship-game drought (25%), Super Bowl drought (15%), playoff losses since 2000 (15%). With these default weights, Dallas ranks **#2 of 32**, behind Miami.
- **Season Misery Score** = `100 × (0.35·(1−win%) + 0.25·clamp((expected−actual)/0.5,0,1) + 0.40·hopeCrush)`. Expected = previous season's win% (no citable preseason odds were found, so a checkable proxy is used instead). hopeCrush = win% if the season ended in the first playoff game, 0.7 × win% if it ended after a playoff win, and 0 if the team missed the playoffs.
- **Heartbreak Score** = `stakes × (leadBlown + dagger + home + rival + 2 × seedGap)`, where stakes is 2 for playoff games and 1 for regular-season games, dagger is +7 for games decided in the final 5:00 or OT, home and NFC East rival are +3 each, and seedGap only counts when both seeds are verified.

All Cowboys aggregates (4–10, 6 one-and-done exits out of 10 trips, 7 of 10 playoff losses by one score) are computed in the browser from the JSON, not typed in by hand.

## Data and sources
- `data/cowboys-seasons.json`: Pro-Football-Reference team page plus Wikipedia's "List of Dallas Cowboys seasons"
- `data/heartbreak.json`: PFR box scores, Wikipedia season and playoff pages, AP (via theScore)
- `data/nfl-teams.json`: StatMuse (playoff and regular-season records since 2000), Wikipedia "List of NFL franchise post-season droughts"
- `data/cross-sport.json`: championshipdrought.com, Wikipedia "Sports in Dallas"
- `data/sources.json`: every URL with what it was used for
- `data/sources/SOURCES-NOTES.md`: raw extraction notes for each datapoint, plus what was dropped and why

All sources were accessed 2026-12-03. The 2026 season was in progress at that point (Dallas 5–7 after Thanksgiving). Drought figures are as of the end of the 2025 season.

## How to update
1. Edit the JSON in `data/` (for example, add the final 2026 record, playoff results, or a new heartbreak game with its box-score URL), and add any new source to `data/sources.json` and `SOURCES-NOTES.md`.
2. Run `node scripts/build-datajs.mjs` to regenerate `js/data.js`.
3. Open `index.html` and check it. Metrics recompute automatically.
4. Optional: re-render `og-image.png` from `og/og-template.html` at 1200×630.

## License
MIT. See `LICENSE`. Not affiliated with the Dallas Cowboys or the NFL.
