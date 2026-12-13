# REALITY V4 — The Art of Living

[Play on GitHub Pages](https://aqmalsalleh.github.io/reality-the-business-game/) · [Life model and decision language](LIVING.md) · [V3 story design](STORY.md) · [V2 intelligence, mathematics and benchmarks](INTELLIGENCE.md)

One life. Infinite possibilities. Explore a fictional life in Malaysia, from your first paycheque or workshop to a possible handover across generations. The game has no connection to real shops, customers, accounts or payment systems.

## Start playing

- **Watch a journey** picks a new starting life. Tap **Continue** to see the AI’s proposal. Read the trade-off. Tap **Continue** again to commit and advance up to three months. **Change decision** lets you intervene. The small play button switches on continuous viewing.
- **Shape my life** sets your age, starting situation, family, ambition and end date. Choose **Make my choices** or **Watch this life**.
- **Write my own decision** opens the English interpreter. Try “Buy land for RM30,000 and build a factory on half of it for RM25,000”. Check the terms, adjust them and tap **Confirm & continue**. **All choices** opens the full catalogue.
- Tap the age and progress line to see family, property, finances and commitments. Review and extend a finished journey. **What if?** starts another path and preserves your original. The book opens saved scenes.
- **Menu → My journeys** lists existing saves. **Menu → Advanced** includes the classic V3 journey and the tools below. A [V3 recovery branch](https://github.com/aqmalsalleh/reality-the-business-game/tree/recovery/v3) preserves the previous release.

## Inside the advanced game

Tap the REALITY logo on the business map to return to the story.


- **Start autonomous journey** opens a separate world with an Adaptive entrepreneur and fresh market and search seeds. Watch the proposed move, then the outcome. Tap the explanation to see alternatives and risks. The journal keeps each decision.
- **Autoplay** or the compass opens the controls. Select an entrepreneur, branch from your current position or ask **Copilot** to wait for your approval. The speed button cycles through Study, Normal, Fast and Rapid. **Take control** returns you to the same day in manual play.
- **Battle** compares personalities in separate matched economies. Expand a result to watch it. Finished trials, including failures, stay in the strategy library. **Save strategy** creates a frozen copy and opens its stress test.
- **Timelines** lets you rewind on a branch. **Strategy** retains the original Monte Carlo lab. Tap the central enterprise to inspect rivals, and the gear to edit assumptions or export all timelines.
- **Restart** repeats a journey from its starting point with its saved seeds and current search depth. **New journey** offers a new starting world. Neither erases previous runs.

## Deployment and data

GitHub Pages serves `main/docs` as static files. No build, subscription, remote inference or backend. Progress is local to the browser and origin. Use **Menu → Advanced → Settings, import & export → Export complete save** before clearing data or switching devices. Import merges timelines. Keep saves out of version control. Use one active tab to avoid concurrent writes.

The V2 recovery point is [29d715c](https://github.com/aqmalsalleh/reality-the-business-game/tree/recovery/v2). V1 is preserved at [dd3a5af](https://github.com/aqmalsalleh/reality-the-business-game/commit/dd3a5afad23ed327ffbab76bd4a5d0e686e7ef97). V1 saves replay under their original rules. Autoplay from a legacy timeline creates a branch with a recorded change to the rival economy.

## Development

`node life-test.js` covers V4 decisions, balances, endpoints, succession and replay. Serve `docs/` over HTTP or HTTPS so workers can load. `node test.js` runs the original accounting and lab tests. `node verify.js` checks V2, replay, rivals and migration. `node story-test.js` checks the narrative against the economic records and the original V2 turn implementation. `node benchmark.js` repeats the held-out experiment and rewrites [benchmarks.json](benchmarks.json), including machine-dependent timings.

The model, planner and journal are independent JavaScript modules. See [the technical notes](INTELLIGENCE.md) for exact functions, sources, measured outcomes and limitations.
