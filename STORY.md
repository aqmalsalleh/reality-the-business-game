# REALITY V3 · Your Life, Your Decisions

A fictional Malaysian workshop opens in January 2027. The owner faces a decision, time passes and the player sees the result. The business can grow, run out of money or change direction. A new journey starts on its own timeline. The game uses local assets and computation and has no connection to real business systems.

## How a scene gets made

1. [story.js](docs/story.js) starts a V2 world with separate random market and search seeds. The default draws one of seven entrepreneurs and applies the existing varied economy. The optional setup accepts a personality, both seeds, the economy and the planning budget. Use all four settings to reproduce the starting conditions.
2. In [tale.js](docs/tale.js), `situation` reads the accounts, workload, current potential demand, capacity, recent orders, market, competitors and available offers. It prefers situations the reader has not seen recently. The opening paragraph uses the default starting state. A saved journey resumes with its own date and balances.
3. In manual play, `moves` filters the engine's legal actions, adds operating policies from the planner, and places three contextual choices and waiting on the first page when available. Menu order conveys relevance to the situation. A shortfall limits choices to available funding. The advanced business map still supports shorter intervals and multiple commitments.
4. While watching, [pilot-worker.js](docs/pilot-worker.js) calls `Intelligence.plan`. The proposed decision is a separate frame. Pausing, looking back or taking control at this point spends nothing. A reloaded proposal is recalculated from the saved state. A different result must be shown before it can run.
5. `Tale.resolve` checks the command offset and action key. `Intelligence.executeTurn` applies the actual choice through the standard command log, then runs up to 90 days, stopping early if cash goes negative. Manual turns use the same path with a player-written decision record and zero search roots. The planner can use the measured effect of the player's intervention when it resumes.
6. `engine.finish` optionally reports completed projects to a temporary array during a story turn. It records the actual failure draw's result, original expense, capitalised amount and completion day. Forecast copies do not write to this array. The narrator also checks for older projects completing during the turn. Failed equipment investments recover 60% of their capitalised portion under the original rules.
7. `receipt` compares the opening and closing accounts and counts sales and requests for the selected company. Profit is the change in cumulative earnings. Net worth is cash plus plant, rental property and inventory at cost, less debt. Owner withdrawals affect cash and net worth. A project's outcome and total profit can have opposite signs. A comparison with waiting uses the existing same-date, same-shock counterfactual. That difference is conditional on the simulated world.
8. `moment` looks for a first qualifying observation of each milestone, including reserves, consecutive profitable months, autonomy, direct commerce, a recovery, net worth, living costs covered by net rent and longevity. It shows at most one new milestone per review and can revisit a condition later if it still holds. Chapters use current conditions and can change in either direction. These story cues have fixed thresholds and do not alter the player's editable V2 goals.

The [V2 equations, research adaptations and benchmarks](INTELLIGENCE.md) still apply. There are no changes to prices, failure draws, income, expenditure, competitor decisions, risk scoring or search budgets. The two hooks are the optional completion record in [engine.js](docs/engine.js) and the optional manual explanation in [intelligence.js](docs/intelligence.js). The story does not award money or set a target outcome.

## Reading and replay

Normal reading time is the greater of 9.3 seconds and 3.4 seconds plus 355 milliseconds per word of title and body. Slow, 2× and Rapid scale this by 1.5, 0.51 and 0.12. Search time is separate. The story clock stops when the page is hidden or a menu opens. Resuming gives the reader a fresh interval for that scene. The business map stops drawing under the story.

The existing version 1 save envelope and IndexedDB store are unchanged. A timeline can optionally include `story` with frames, playback settings and a read position. A frame records its date, title, text, illustration, cash, net worth and offsets in the decision log. Replaying reads stored frames. **What if?** copies the log up to the earlier choice, trims later scenes and journal entries and reconstructs the opening state of that choice. Recovery financing also uses a copy. [timeline.js](docs/timeline.js) validates records during import.

Old saves stay accessible. Opening a legacy line as a story makes a copy. A V1 copy can activate the V2 competitors through a recorded command. Existing events before story mode remain available in the advanced journal. If play advances in the business map, coming back opens a fresh situation at the new date. The story does not invent scenes to fill those gaps.

Progress belongs to this browser and site. Export the complete save to move between devices. Import merges timelines. Avoid simultaneous play in multiple tabs because the most recent save wins. If browser storage becomes unavailable, use the export option before leaving the page.

## Illustrations

Original paintings were generated once using the built-in image generation tool in text-to-image mode. The site serves three local WebP images totalling about 894 KiB. CSS selects the relevant view from each four-scene sheet. The opening image alone is about 231 KiB.

| File | Art direction used for generation |
| --- | --- |
| [begin.webp](docs/art/begin.webp) | A founder in an ink-blue shirt looks out from a small garment workshop over Kuala Lumpur and the Petronas Towers at sunset. Amber light on the cutting table, room for type at left. |
| [work.webp](docs/art/work.webp) | Four cinematic paintings of a working garment floor, embroidered abayas and parcels, late accounts on a rainy night and a local boutique. Warm light against deep blue shadows. |
| [horizon.webp](docs/art/horizon.webp) | Four matching paintings of an automated embroidery machine, a trading port, the city from a high office and a quiet hillside break. |

Illustrations evoke the circumstances. The written record supplies the exact company, staff and financial facts. There is no runtime image or language service.

## Verification and recovery

- `node test.js` runs the original accounting, extremes, lab, outcomes and timeline checks.
- `node verify.js` checks the V2 planner, rival games, accounting, long runs, replays, workers, legacy saves and controlled experiments.
- `node story-test.js` compares 84 autonomous turns across all seven personalities with direct execution through V2. It also covers pending proposals after reload, first-choice and later branching, all 41 opening actions in a sample world, 40 automation attempts, insolvency and recovery, V1 and V2 records, imported data validation and a 20-year story.
- Browser checks use desktop Chrome and portrait viewports of 375 × 667, 390 × 844 and 430 × 932. Those checks cover reading, one-tap starts, manual decisions, intervention, pause, resumption, history, saved positions and the advanced map. Physical iPhone Safari remains untested.

The narration is local and rule-based. Similar situations may repeat. The game uses 30-day months and the main story summarises a quarter at a time. Smaller events within that period remain in the detailed records. Amounts in prose are rounded. All parameters and results are fictional.

GitHub Pages serves the `docs` folder on `main`. [Recovery branch for V2](https://github.com/aqmalsalleh/reality-the-business-game/tree/recovery/v2) preserves commit [29d715c](https://github.com/aqmalsalleh/reality-the-business-game/commit/29d715c94eb9044ee0301623b2d54f2d354a9838). To restore that application, revert the V3 release commit on main and redeploy the same Pages source. Export progress first. V2 understands the financial commands but has no story reader.
