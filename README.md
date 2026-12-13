# REALITY V3 — Your Life, Your Decisions

[Play on GitHub Pages](https://aqmalsalleh.github.io/reality-the-business-game/) · [Story design and verification](STORY.md) · [Intelligence, mathematics and benchmark results](INTELLIGENCE.md) · [Original release](https://github.com/aqmalsalleh/reality-the-business-game/tree/recovery/v1)

A single-player strategy game starting with a fictional Malaysian fashion business. Simulated outcomes are for exploration only. The game has no connection to actual shops, customers, accounts or payment systems.

## Start playing

- **Watch a journey** starts a fresh story in Kuala Lumpur. A local planner chooses the next move. Watch the decision, then see how it turned out. Tap **Why?** for the reasoning or **Details** for the accounts.
- **Play my story** gives you the choice. Each turn covers up to three months. **More options** includes other available projects and companies.
- **Take control** lets you replace a proposed move before money changes hands. **Watch from here** hands the same business back to the entrepreneur.
- The arrows turn the page. Tap **1×** to cycle through faster and slower reading speeds. The book opens **Story so far**, where you can reread a scene or replay the journey.
- **What if?** keeps your original path and starts a new one before the choice. **Menu → My journeys** opens either version. **Continue journey** resumes your active save.
- **Menu → Create a journey** offers optional personality, market, planning depth and repeatable seeds. **Menu → Advanced** contains the original game and all its tools.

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

Serve `docs/` over HTTP or HTTPS so workers can load. `node test.js` runs the original accounting and lab tests. `node verify.js` checks V2, replay, rivals and migration. `node story-test.js` checks the narrative against the economic records and the original V2 turn implementation. `node benchmark.js` repeats the held-out experiment and rewrites [benchmarks.json](benchmarks.json), including machine-dependent timings.

The model, planner and journal are independent JavaScript modules. See [the technical notes](INTELLIGENCE.md) for exact functions, sources, measured outcomes and limitations.
