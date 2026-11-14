# Mascota: a pixel mascot that lives in Claude

A mod for Claude Code / Claude Desktop. A small pixel mascot sits in a band above the prompt and in a side panel,
and reacts to what Claude is doing: reading, searching, writing, running commands, waiting for you, sleeping.
The panel also shows cards with usage, activity and edited files, and a replay of the edits.

![Panel cards, rendered with sample data](docs/panel-cards.png)

*Una mascota pixel-art que vive en Claude: reacciona a lo que hace (leer, buscar, escribir, esperar, dormir) y tiene un
panel lateral con tarjetas de uso, actividad y archivos. La interfaz está en español.*

The image above is the panel's cards rendered with sample data, not a capture of someone's chat.

## Install

Requires Claude Code / Desktop with mods (v2.1.323 or later).

```bash
claude plugin marketplace add Tamara1001/claude-mascota
claude plugin install mascota@claude-mascota
```

Restart Claude Desktop. The `/mascota` command opens the panel; it also opens on its own when a session starts.

## About the artwork

This repository ships **only a small placeholder mascot** (an original robot drawn for this mod), used for every
state. The animated character set I use personally comes from a community project without a redistribution licence,
so it is not included.

To use your own art, drop SVG files into `assets/` (panel, 240x220, `viewBox="-20 -40 240 220"`) and `assets-small/`
(the band above the prompt), named after the state:

`asleep-fluid`, `committing-fluid`, `compacting-fluid`, `context-nearly-full-fluid`, `directing-helpers-fluid`,
`done-fluid`, `error-fluid`, `greeting-fluid`, `idle-fluid`, `plan-progress-fluid`, `reading-fluid`,
`running-commands-fluid`, `searching-code-fluid`, `searching-web-fluid`, `server-running-fluid`, `testing-fluid`,
`thinking-fluid`, `typing-fluid`, `using-tool-fluid`, `waiting-for-you-fluid`, `walking-fluid`, `writing-fluid`
(in `assets-small/` the same names without `-fluid`: `asleep`, `reading`, ...). A missing file falls back to
`idle-fluid.svg` / `idle.svg`.

Animate with SMIL (`<animate>`), not CSS: the panel does not apply an SVG's `<style>`.

## What it does

- **Band above the prompt:** mascot, what it is doing, message count, and a button to open the edit replay.
- **Side panel:** scene (follows the time of day, or pick one), activity, edited files, tool counts, usage cards
  and a pause button. The panel has its own colour palettes (Neon, Violet, Forest, Warm) with a selector at the bottom.
- **Optional integrations:** context, cache and plan-limit figures come from the
  `token-weather` mod (by hamzafer) if you have it installed; without it those cards are empty.
  The file and agent buttons open other panes (`filetree`, `savvy-agents`) when those mods are present.

It pairs well with [claude-neon-rain](https://github.com/Tamara1001/claude-neon-rain), a Neon Rain app theme whose colours
match the panel's default palette, but the two are independent.

## Files

- `hooks/register.tsx`: the mod (band, panel, cards, replay, commands).
- `hooks/palettes.ts`: panel colour palettes.
- `hooks/bands.ts`: stacking convention shared with other mods' bands.

## License

MIT, see [LICENSE](LICENSE). The placeholder mascot is original and covered by the same license.
Not affiliated with or endorsed by Anthropic.
