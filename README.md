# Lobbyism Simulator

A Sims-like EU Parliament lobby sim for [Advent of AI Slop](https://advent-of-slop.quesma.com) day 19 ("Your own
Sims"). Pick an industry, walk little lobbyists around the building, bribe MEPs and clerks, pass your drafts, and
block the occasional law that helps the public. First faction to the influence threshold wins.

Every "lobby" on the page was first written "corruption", struck out, and corrected. That is the gag, not a bug.

## Sources

No external data, pictures, or sounds. Everything is drawn and synthesised in the browser:

- Sprites: drawn procedurally on a `<canvas>` (top-down, pixel style).
- Splash cover: `public/cover.jpg` (supplied PNG, resized to 1280px JPEG to keep it light).
- Music: generated AAC loops for the menu (main theme) and the vote scene, lazy-loaded; blips are WebAudio.
  No vocals anywhere.
- End screens: two generated tracks (Minimax-Music3) for win and defeat, encoded to AAC with macOS `afconvert`
  (`public/audio/won.m4a`, `lost.m4a`, ~460 KB each vs 5.5 MB WAVs), lazy-loaded only on the matching end screen.

## How it was made

- Model: `julia/swift-qwen4-35b-a3b`.
- Agent: omp.
- Tokens: not measured for this session.

Built with Vite + TypeScript (strict), no framework. `pnpm build` typechecks and bundles to `dist/`.