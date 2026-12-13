# REALITY V2 · Intelligence and mathematics

Release notes for the browser game, 13 December 2026. All amounts below are fictional ringgit. Every performance result is conditional on the game rules and the sampled worlds. None estimates what a real business will earn.

## What the player is watching

A review starts with a copy of the state on screen. A worker tests paths in the same simulator that manual play uses. Only the selected opening can be executed. The entrepreneur observes up to 90 days of trading, compares the result with waiting under the same shocks, updates its search preferences and plans again. Copilot pauses for approval. A replay reconstructs historical transitions and shows the recorded reasoning even if a different plan would win today.

- [engine.js](docs/engine.js) defines `start`, `choices`, `enact`, `finish`, `economics`, `tick`, `rivalRound`, `kite` and keyed draws.
- [timeline.js](docs/timeline.js) supplies `perform`, `simulate`, `parallel` and `validate`. [game.js](docs/game.js) handles manual commands, timeline comparison and the local save adapter.
- [intelligence.js](docs/intelligence.js) implements proposal, search, evaluation, feedback, reporting, trials and robustness. [pilot-worker.js](docs/pilot-worker.js) runs forecasts, experiments and sequence tests outside the rendering thread.
- [journey.js](docs/journey.js) implements `request`, `commitTurn`, `replayStep`, `discovery` and `arena`. [cosmos.js](docs/cosmos.js) renders the network. [lab.js](docs/lab.js) retains the original lab and [guide.js](docs/guide.js) describes the base model in the game.

## Sources and actual implementation

### Google Research and Google DeepMind · 25 November 2026

[Cogentic release index](https://github.com/google-research/google-research/tree/master/cogentic_research_papers) · [An Exact Polynomial-Time Algorithm for 1/5-Approximate Nash Equilibria in Bimatrix Games](https://github.com/google-research/google-research/tree/master/cogentic_research_papers/bimatrix_nash_equilibrium) · [paper, Lemma 2.3](https://github.com/google-research/google-research/blob/master/cogentic_research_papers/bimatrix_nash_equilibrium/paper.pdf). The directory credits Cogentic with Gemini 4. Paper © 2026 Google LLC, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The following is an independent, modified JavaScript implementation of a specific subroutine.

**Direct mathematical implementation of Lemma 2.3(a), specialized feasibility test from (b).** The paper gives an algorithm for general rational bimatrix games. The game needs two vendors choosing two prices. `engine.js → normalize, regret, kite, rivalRound` use floating point. Let x and y be probabilities of quoting low. For each player, regret is the best unilateral pure-action payoff minus expected payoff against the other player's mix. Normalize each vendor's four profits to [0,1], mapping constant payoffs to zero.

With e = 0.2, the kite requires both `0.8 r₁ + 0.2 r₂ ≤ e` and `0.2 r₁ + 0.8 r₂ ≤ e`. At fixed x each of the four pure deviation pairs gives two affine inequalities in y. Intersect all eight with [0,1]. Try the previous x, then 0.5, 1, 0, 0.25 and 0.75. Use the feasible y nearest the previous y. If one regret r exceeds e, move that player's distribution a fraction `1 − e/r` toward its best response. Recompute both regrets and check the bound within 10⁻⁹. Fallback enumerates pure equilibria and then solves the two indifference equations.

This makes both quotes responsive to each other's payoffs, with a measurable deviation bound absent from V1. In 10,000 synthetic [0,1] matrix pairs, mean maximum regret was **0.14164** against **0.16407** for two fair coins, 3,125 cases used the corrective mixture and the largest observed regret was 0.20000000000000018. All passed the kite route. See [verify.js](verify.js). The test measures local pricing incentives. It says nothing about real markets or player profitability. The full MaximinKiteNE filter bank, exact-rational solver, dual certificates and Lean formalization are outside this implementation. A 2×2 game can also be solved exactly by elementary methods. The approximate method admits inertia around the preceding month's quotes.

### Garrett, Yan and Kingston · 7 November 2026

[Sampling-based Model Predictive Control as Sequential Monte Carlo Inference](https://arxiv.org/abs/2611.10877), arXiv preprint v1. **Mathematical adaptation** of proposal-driven trajectory sampling and effective-sample-size resampling. Sequential Monte Carlo and receding-horizon control both predate the paper. Its experiments concern control and robotics. Applying them to discrete business decisions is an unvalidated design choice.

`intelligence.js → generate, resample, fork, evaluate, plan` propagate a population of trajectories, each with its own simulated state, path, seed and log weight. After each 90-day segment, add `clip((U_after − crisisPenalty − U_before)/28000, −6, 3)` to the log weight. The penalty on negative cash is max(55,000, 65% of absolute opening wealth). With `wᵢ = exp(logWeightᵢ − maxLogWeight)`, effective sample size is `(Σwᵢ)²/Σwᵢ²`. Below 0.68 times the population, one uniform offset and equally spaced points in the cumulative distribution select new parents. Clone their state and prefix, reset weights, and propose new continuations. Clones initially share shocks. Hold is always legal and also proposed with 16% probability at later stages.

Keep the best average-gain prefix per opening, replacing it with the highest-utility surviving full path for that opening when available. Re-evaluate candidates on new paired environments. Missing or infeasible follow-ups become waits. This extends V1's fixed pairs to sequences of up to 12 decisions. Selection biases, shared ancestry and path collapse remain possible. The Quick ablation below found a small median gain from resampling and a lower mean. There is no unbiased posterior or optimality claim.

### DeepMind · ICLR 2022

Danihelka, Guez, Schrittwieser and Silver, [Policy Improvement by Planning with Gumbel](https://openreview.net/forum?id=bERaNdoegnO), section 2, and [Mctx](https://github.com/google-deepmind/mctx). **Direct sampling rule with a game-specific prior.** `intelligence.js → available, bias, propose, generate` rank legal actions by `bias − noise × ln(−ln(max(10⁻¹⁰, uniform)))`. Take distinct top-k openings without replacement and use single samples for continuation. Always add waiting and the best local price test if absent. This gives affordable diversity as firms and options multiply. Gumbel sampling itself is older. There is no neural model, tree backup, full Gumbel MuZero, or inherited policy-improvement guarantee. Greedy proposals actually won on median wealth in the small Quick comparison below.

### Inherited techniques and reviewed alternatives

- Glasserman and Yao, [Common Random Numbers](https://doi.org/10.1287/mnsc.38.6.884), 1992. `engine.js → random` uses keyed 32-bit streams by day and event channel. `evaluate`, `trial` and `executeTurn` reuse exogenous shocks within comparisons. Project draws depend on completion date, firm, kind and argument. Endogenous competition can diverge. Covariance need not be positive.
- Karnin, Koren and Somekh, [Almost Optimal Exploration in Multi-Armed Bandits](https://proceedings.mlr.press/v28/karnin13.html), 2013. `lab.js → investigate` retains V1's sequential-halving adaptation. Start at six paths per project, prune half and double sample count until at most four remain. Test price alternatives separately on 48 paths. Include a passive control. The lab remains the benchmark. Its seven one-at-a-time sensitivities use 32 paired paths per change of up to 10%.
- Inspected the public repositories and their root licenses. [OpenAI Math](https://github.com/openai/math), [Anthropic Formal Math](https://github.com/anthropics/formal-math) and [DeepMind Formal Papers](https://github.com/google-deepmind/formal-papers) focus on particular proofs and formalization. Those results do not supply business transition laws. [OpenSpiel](https://github.com/google-deepmind/open_spiel) provided conceptual background for simultaneous actions and payoff tables. [Optax](https://github.com/google-deepmind/optax) and [OR-Tools](https://github.com/google/or-tools) were reviewed. Discontinuous project failures and an existing fast simulator favored direct feasibility checks and sampling over gradient training or an external solver. [Google Research](https://github.com/google-research/google-research) was used for the Cogentic paper above. The reviewed code roots include Apache 2.0 terms, with distinct data and paper licenses including CC BY 4.0. No external code, model weights, proofs or datasets are distributed.
- [AlphaEvolve](https://arxiv.org/abs/2506.13131), June 2025, was reviewed for iterative discovery. No LLM program generation or automated code evolution is deployed. The strategy library measures rarity within the player's own journeys. A rare action need not be a good action.

## Original design and selection rules

The game combines the methods above with its own constraints, style utilities, short-term test, memory and journal. There is no prerecorded action order. A new automatic journey draws independent unsigned 32-bit seeds for markets and proposals via browser cryptography. Varied starts draw demand 0.85–1.20, costs 0.92–1.10, elasticity 1.3–2.4 and shock intensity 0.6–1.6. Seeds, commands, goals and observations travel with a timeline.

| Planner | Sampled openings¹ | Copies | Quarters | Full plans shortlisted² | Fresh worlds per finalist |
|---|---:|---:|---:|---:|---:|
| Quick / battles | 7 | 1 | 5 | 3 | 3 |
| Balanced / default | 12 | 2 | 8 | 6 | 8 |
| Research | 20 | 4 | 12 | 10 | 32 |

¹ Plus any missing control and best local price. ² Add the best isolated opening if omitted, stand-alone versions of multi-step investments and a passive control. The experimental 40-world variant below is only for benchmark matching.

`available` draws from the same firm-specific actions as manual play. Founder load, cash, duplicate jobs, skill and reputation requirements bind at execution. The planner also screens out emergency restructuring, loans at debt ≥30k or cash >16k, asset purchases leaving <20k, redundant hires and certain duplicate investments. It tests price multiples 0.93, 1, 1.12, 1.25, 1.40, 1.55, 1.72 and 5, 8 or 10 working hours. It avoids repeating identical policy and selected financing or staffing moves for three reviews. It can walk away from a proposed plan. Already funded projects run to completion or failure.

`bias` uses unit contribution times min(demand, capacity) for prices, and style affinity, spare stations, coverage, utilization and cost relative to cash for projects. `priorities` and `utility` give each personality different mathematical trade-offs. Define W as net worth, H as wellbeing, D as debt and C as cash. All bonuses below are **selection points only**. They never enter the books. The base utility is `W + 130H − 0.08D + min(0,C−18000)`. Conservative doubles the shortfall term. In the table L(x) = ln(1+x), A is group autonomy, S is knowledge, T is total tech plus IP, F is living-cost coverage after interest, N is number of firms, K is number of sectors and M counts distinct foreign markets.

| Style | Tail weight | Noise | Added points |
|---|---:|---:|---|
| Technologist | .26 | .83 | 28000 L(T) + 42000 A + 350 S |
| Industrialist | .32 | .70 | 28000 Σ[L(staffed stations) + .35 L(process)] + 7500 L(first firm's product count) |
| Empire Builder | .20 | .90 | 32000 K + 19000 M + 8000 ln(N) |
| Conservative | .65 | .47 | .52 min(C,95000) − .9 D + 27000 min(1,F) |
| Disruptor | .08 | 1.45 | 9000 K + 13000 L(total IP and products) |
| Explorer | .23 | 1.80 | 11000 A + 120 S, with extra repeat penalties in proposals |

Adaptive reselects a style at each review. Cash under RM32k or debt above cash prioritizes reserves. Health below 58 or coverage below .68 favors automation. Otherwise capacity pressure, accumulated capital and a seeded half-year preference influence the choice. Random personality instead selects a single profile at launch.

For each candidate, `evaluate` computes `(1−t) mean(U) + t P15(U) − crisisRate × (.55+t) × max(50000, |W₀|)` where t is tail weight. `plan` screens with 53% full-plan score and 47% isolated first move, then ranks on fresh trials with 58% full and 42% isolated. Scale the isolated score by depth / min(depth,4). This is a heuristic to expose expensive openings carried by favorable late moves. It scales level values as well as gains. The displayed median, P10, P90 and cash-crisis frequency describe the full candidate, not its utility. Empirical percentiles use sorted zero-based index floor(p n), averaging the two middle observations for an even median. Quick's P10 is its minimum. Selection on the reported samples can make the winner's outlook optimistic.

`explain` compares current unit margin, potential orders and capacity, overhead coverage and finalist scores. `executeTurn` commits through `perform`. It records outcomes, actual elapsed days and a same-shock waiting path. When that control ends early, no equal-date effect is used. Otherwise the action's feedback is its wealth delta against waiting. For the last ten reviews of all actions, matching types contribute `Σ w clip(delta/6000,−2,2) / (1+Σw)` with `w = .78^age`. Repeats subtract 0.7 each for Explorer or 0.24 otherwise. This is short-memory online learning. It can undervalue delayed benefits and conflate different firms. It cannot infer real-world causality.

A cash crisis, 240 reviews, eight holds or eight strictly alternating moves halt the pilot. The player can recover manually, branch or begin a new chapter. The next-event option checks for shock changes, offer changes, project completions and cash exhaustion within a quarter. Foreground playback has 21 s, 9.5 s, 1.8 s and 0.12 s phase delays, plus computation time. Significant reviews linger 25% longer. Backgrounding interrupts work. Completed battle trials remain saved. Open panels pause the journey.

## World and accounting

`engine.js` is the executable specification. `sectors` gives all seven fictional sector tuples in order of unit price, input cost, output rate, order rate and daily wage. `choices` lists every price, delay, load, probability and prerequisite. `finish` gives each success effect. The in-game **Intelligence & Mathematics** also explains the base equations. One year is 360 days. The starting balance is RM80k cash, RM40k equipment and RM15k rental assets less RM15k debt. Settings allow different opening balances.

| Adjustable input | Default | Allowed interval |
|---|---:|---:|
| Demand | 1 | 0.3–3 |
| Input cost | 1 | 0.4–2 |
| Platform fee % | 16 | 0–40 |
| Debt APR % | 9 | 0–30 |
| Shock intensity | 1 | 0–3 |
| Monthly withdrawals | 3,300 | 0–50,000 |
| Price elasticity | 1.65 | 0.3–4 |
| Price multiple | 1 | 0.6–2 |
| Founder hours | 8 | 3–12 |
| Target buffer in days | 1 | 0–8 |

- `W = cash + property + plant + stock value − principal = W₀ + cumulative profit − withdrawals`. Daily profit is revenue less fees, weighted-average cost sold, payroll and other operating costs, expenses, interest and wear, plus rent. Production consumes cash at input cost and increases inventory. Principal payments, borrowing and asset transfers do not generate profit. Payments for projects are expensed immediately except workstation cost and RM12k / RM30k equipment on launches / purchases. A failed project salvages 60% of its equipment commitment and writes off the balance. Failure risk for risky projects is rounded to a percentage point after clipping `baseRisk (1.1 − skill/140) + .08 (1−H/100)` to [.01,.85].
- Property earns 4.5% per year and sells at a 5% loss. Equipment outside unfinished jobs depreciates by 10% / 360 per day. Interest is D × APR / 36000. The credit ceiling before principal is RM25k + .65 plant + .55 property + .4 inventory, rounded down to thousands after subtracting principal. Negative cash freezes trading. Manual rescue adds debt and reduces reputation.
- Independence is `1 − .9 exp(−.92 managers − .39 tech − .17 process − .09 IP)`. Group autonomy is its simple mean. Coverage is remaining hours divided by summed `(1−independence)(5+√staff+.6 markets)` capped at 1. Execution blends independence with supported work at `(.48+.52 coverage)(.8+.0025 H)`. Output capacity is staffed stations × sector rate × execution × `[1+.33 L(tech)+.15 L(process)]`. Gains diminish. Each automation level also adds RM39/day. Wellbeing moves .7% daily toward 110 less five per working hour and three more per committed hour, with the target clipped to [10,100].
- Units made are bounded by whole available capacity including the fractional carry, affordable inputs and the gap to the target of potential orders × (1 + buffer). Units sold are bounded by physical stock and realized demand. Input multiplier is `costSetting × [1−.21(1−exp(−.32 process−.26 IP))]` times 1.18 in a squeeze. Direct channel fees are 3.5%. Daily overhead is 65 + payroll + 14 per station + 175 per manager + 39 per tech + 35 per IP + 24 per extra product + 96 per foreign market + 92 times direct share + .0006 times pre-sale stock value.
- Let B be sector orders × demand setting × market. Potential orders are B times `priceMultiple^(−elasticity) × (.56+.008 reputation) × (.94+.0025 skill) × (1−pressure) × [1+.27(1−exp(−fans/3400))+.055 ln(N)] × [1+.65 L(ads)] × [1+.38 ln(products)+.52 markets+.2 L(IP)]`, adjusted for shock and promotion. V2 caps this at B × (1.85 + .8 markets). Daily noise adds up to ±.405 times shock intensity to the multiplier, clipped to [.1,3], with stochastic rounding. Domestic orders share a floor(1.85 B) pool by sector in founding order. Each company can reach up to floor(.8 B × markets) additional orders. The map shows potential before allocation.
- Followers decay .3% daily and rise by .4 + .45 direct share per sale. Ads decay 1.9%. Reputation moves .4% toward `60 + .14 skill + 1.8 process` minus .21 times the unfilled fraction, bounded [5,100]. Monthly market deviation retains .73 of the previous deviation plus uniform noise ±.265 times shock intensity. Index bounds are [.42,1.72]. Monthly shock probability is .18 times intensity. Conditional on a shock, 55% cut demand 26% and raise inputs 18%, otherwise demand rises 22%. Eligible monthly opportunity probability is .32 + .003 skill.
- `rivalRound` creates two firms per active sector with RM28k each. They pay for marketing, capacity, automation or efficiency using under 42% of cash per investment, or wait. Weighted random priorities respond to utilization, existing upgrades and player appeal. Quote options are .90 and 1.16 times base. Rival appeal is `(1+.24 ads+.12 L(tech))/quote^2.7` for active suppliers. Player appeal sums `(.5+reputation/105+.15 direct+.13 L(IP))/price^1.6`. For each price pair, vendor quantity is the lesser of `capacity × (1+.19 L(tech))` and its share of twice shock-adjusted B using total appeal plus .75 in the denominator. Daily profit is quantity times `(.88 × basePrice × quote − input × costSetting × (.83+.17/(1+process)))` less `basePrice × (.22 capacity+.028 sectorOrders)+26 tech`. Prices and daily contributions persist until the next monthly review. Distressed slots have a 9% chance of a new entrant per review.
- Pressure uses `P = Σ rivalAppeal × min(1.5, 2 capacity/sectorOrders)`. Each player's firm loses a fraction `clip(.115(P−1.35)+.09(sameSectorFirms−1)+.025 markets,0,.65)/(1+.22 IP)` of potential demand. Rivals have a separate simplified volume estimate. The combined economy is not a closed exchange. Firms share owner cash in founding order, inventory includes packaged services, and the simulation omits taxes, currency, default law, valuation multiples and many real constraints. All coefficients and strategic trade-offs are invented.

## Controlled comparison

[benchmark.js](benchmark.js) and [72 raw runs](benchmarks.json) · Node 24.24.0, single process, cloud CPU. Wall times are observations from this environment and exclude the browser UI. **These are small experiments.** The held-out seeds were separate from development runs. The two-year result does not demonstrate long-run dominance.

- Twelve paired worlds, 720 days each, up to eight reviews every 90 days. Market seed = floor(random(20974429, j, 411) × 2³²), search seed from (972021, j, 955), j = 0…11. Three replicates per condition. Neutral uses defaults. Lean has RM24k cash, 1.1 cost and .94 demand. Stress has RM35k cash, 1.23 cost, .73 demand and 1.6 shock. Growth uses 1.21 demand and 2.05 elasticity. Development runs used separate seeds including 8100709 and 813221.
- Hold world dynamics constant at V2, including rival responses. V1 is the original decision rule from `lab.investigate` with a one-year horizon, eight finalist paths, full elimination and sensitivity passes. It evaluates the first firm and prespecified pairs. Apply only the first choice each quarter. V2 uses Adaptive with up to eight steps, a broader menu and the same actual trading and crisis rules. The comparison measures complete policies including their action spaces. It does not isolate planning depth.
- Count simulated forecast days per actual decision, including V1's 448 sensitivity paths, which do not affect its selection. The benchmark-only V2 variant uses 40 fresh trials to approach the full V1 lab budget. Its total work is about 15% lower. Excluding sensitivity narrows V1 work substantially. Default Balanced is shown separately. Alternating the V1 and budgeted execution order helps with warmup effects. Browser worker startup, rendering and storage can add latency.
- Keep frozen balances at failure. The common reporting score is .70 mean wealth + .30 P10 wealth − 60,000 × crisis fraction. This differs from style utility. Distinct moves count unique first-action keys per run, including waits and price levels, without separating all firms or industries. Plan length here counts the proposed non-wait steps, including conditional follow-ups that may never be taken.

| Two-year result | Original V1 lab | V2 Balanced | V2 budget comparison |
|---|---:|---:|---:|
| Median wealth, RM | 413,700 | 437,379 | 475,995 |
| Mean wealth, RM | 375,760 | 386,796 | 421,584 |
| P10 wealth, RM | 157,931 | 158,413 | 39,084 |
| Cash crises | 1/12 | 1/12 | 2/12 |
| Common risk score | 305,412 | 313,281 | 296,834 |
| Mean founder independence | 31.11% | 24.99% | 21.36% |
| Mean distinct actions | 5.58 | 6.00 | 5.58 |
| Mean / maximum proposed moves | 1.53 / 2 | 6.33 / 8 | 6.03 / 8 |
| Forecast days per review | 554,958 | 142,910 | 472,680 |
| Milliseconds per review | 695 | 134 | 614 |

Balanced beat V1 in 7/12 matched worlds. Mean paired difference +RM11,036 with standard error RM20,794. Its worst difference was −RM168,826. The larger budget won 9/12, mean +RM45,823 with standard error RM21,142 and worst difference −RM121,495. For paired differences d, the reported descriptive SE is √[Σ(d−mean d)²/(n(n−1))]. Treat variation across the four conditions cautiously. Each condition has only three runs.

| Mean paired wealth difference vs V1 | Neutral | Lean | Stress | Growth |
|---|---:|---:|---:|---:|
| Balanced, RM | +59,990 | +35,775 | +22,430 | −74,052 |
| Larger budget, RM | +106,134 | +91,006 | −12,789 | −1,057 |

V1 had higher mean autonomy, led the growth setting against both variants, and had a better adverse outcome and common risk score than the 40-trial planner. Deeper search can pursue investments that suffer in bad markets. The second-smallest outcome determines P10 in these samples.

### Planner ablations

Same evaluation worlds and the same Quick budget. Disabling resampling keeps all particles. The greedy variant orders both root and continuation proposals by the prior, retaining random waits and simulation uncertainty. Paths consume different numbers of draws so only the external environments are exactly matched.

| Quick variant | Median RM | Mean RM | P10 RM | Cash crises | Mean autonomy | ms/review |
|---|---:|---:|---:|---:|---:|---:|
| Full | 437,172 | 378,285 | 38,887 | 2/12 | 26.33% | 30 |
| No resampling | 433,754 | 391,599 | 39,066 | 2/12 | 28.22% | 32 |
| Greedy proposals | 458,167 | 414,390 | 37,407 | 2/12 | 25.30% | 31 |

The resampling rule improves the median slightly here at the expense of mean wealth. Random proposals explore beyond the prior but did not improve the sample median. More worlds, other horizons, tighter compute matching and independent evaluation of selected forecasts would make better future tests.

## Experiments, storage and verification

**Battle** uses `trial` to fork a common state and change future shock seeds at a recorded boundary. Different contestants live in separate worlds. Each has its own market rivals. The leaderboard uses completed matched sets only. Group by style, rank by median net worth and report empirical P10 and P90. Each quarter's curve averages wealth with stopped paths carried forward. Survival requires reaching the horizon with nonnegative cash, so an early cycle stop also counts as a non-completion. Maximum drawdown uses the maximum of (running peak − wealth) / max(1, running peak) over daily closes. Innovation sums automation and IP, breadth counts industries, reach counts distinct foreign markets. Living coverage divides nonnegative monthly rent after interest by max(1, monthly withdrawals). Paired differences and SE use the first selected profile as reference.

**Library** records the rarest move type relative to other local runs, initial demand and input costs, best and worst observed intervals against waiting, and a 16-seed fixed-action stress test in `robustness`. The stress test skips infeasible moves, holds the initial parameters fixed, and uses matching control shocks. It evaluates the recorded sequence without replanning. Manual interventions or delayed benefits can make comparisons difficult. Results and journals are personal simulation records.

**Compatibility** retains the `reality-v1` IndexedDB key, a localStorage fallback and the version 1 JSON envelope. A new line carries `world: 2`. Original lines replay their historical pressure function. The `economy` command enables V2 on an opt-in branch. A `scenario` command changes future shocks. Each pilot entry refers to exact command offsets. Replay uses those commands, while Restart recomputes with saved seeds and current depth. Changing depth, manual actions or event stepping can change a rerun. Import validates and replays before merging. The import guard caps total recorded time at two million simulated days. Export periodically, especially before clearing Safari data. There is no cloud sync. The battle leaderboard is session-local, while finished timelines and journals persist.

**Checks run** with [test.js](test.js) and [verify.js](verify.js) include 4,611 original balance checks, 1,024 paths per original finalist, project failures, extreme parameters, 72,000 V2 days with production limits and monthly reconciliation, legacy saves and branch isolation, rival investment and distress, 10,000 matrix tests, crisis and recovery, repeated seed identity, seven distinct three-year paths under matched seeds, 84 replayed decision outcomes with wait comparisons, forecast text checks, and two completed 20-year trials. Interactive browser testing included desktop and portrait layouts at 375, 390 and 430 CSS pixels, controls, branching, replay, Copilot, a nine-run battle and library stress testing. Mobile layout checks used Chromium emulation. Physical iPhone Safari performance remains unmeasured.
