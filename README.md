# REALITY — The Business Game

[Play REALITY](https://reality-the-business-game.reassuringhill7.chatgpt.site)

A browser strategy game about building a portfolio from a fictional Malaysian fashion company. Everything in the model is illustrative. There is no connection to a real shop, customer record, payment service or business account.

Serve the contents of docs from a static HTTPS host. There is no build step, backend or runtime dependency. Run node test.js for accounting, replay, stress and optimisation checks.

## Architecture

- docs/engine.js contains the daily state transition, keyed random streams, decisions, costs and delays.
- docs/timeline.js records the initial balances, parameters and ordered commands. Replaying the journal reconstructs the state, including incomplete projects and offers.
- docs/lab.js runs the independent strategy search in a Web Worker. All results are hypothetical.
- docs/guide.js contains the equations, assumptions, references and research applicability notes accessible in Settings.
- docs/game.js supplies the controls and versioned local save adapter. An authenticated sync provider could implement the same asynchronous read and write methods. Version 1 is a JSON object with active index, lines and last update time. Import merges journals and switches to the imported active timeline. No exported save belongs in source control.
- docs/cosmos.js and docs/icons.js draw the interactive graph and original artwork.

The model treats a year as 360 equal business days. The objective is exploration. Matched simulations are not evidence for real financial decisions.
