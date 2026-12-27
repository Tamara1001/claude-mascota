# Mascota: a pixel mascot that lives in Claude

A mod for Claude Code / Claude Desktop. A small pixel mascot sits in a band above the prompt and in a side panel,
and reacts to what Claude is doing: reading, searching, writing, running commands, waiting for you, sleeping.
The panel also shows usage, activity and edited files, and a replay of the edits.

![The panel at three widths, rendered with sample data](docs/panel-cards.png)

*Una mascota pixel-art que vive en Claude: reacciona a lo que hace (leer, buscar, escribir, esperar, dormir) y tiene un
panel lateral con uso, actividad y archivos. La interfaz está en español.*

The image above is a simulated render of the panel at three widths with sample data, not a capture of the app.

## Install

Requires Claude Code / Desktop with mods (v2.1.323 or later; v2.1.334 for Clawd on the message box).

```bash
claude plugin marketplace add Tamara1001/claude-mascota
claude plugin install mascota@claude-mascota
```

Restart Claude Desktop. The `/mascota` command opens the panel; it also opens on its own when a session starts.

## Clawd on the message box

![Clawd at work in the four palettes, and some of his outfits](docs/companero.png)

In the desktop app a small animated Clawd stands above the message box and acts out what Claude is doing: thinking,
running commands, editing, reading, browsing, replying, compacting. Each subagent gets a mini beside him, messages travel
as paper planes and letters, and he passes the time and falls asleep when nothing happens.

- His screens, computers and clothes take the colours of the palette chosen in the panel.
- **Wardrobe:** right-click him, press **Ropero** in the panel or run `/ropero`. Outfits are kept across sessions.
- **Hide him** with the button in the panel's actions; he then goes back to the band, small.

This part is adapted from [busy-clawd](https://github.com/samyin999/busy-clawd) by samyin999 (MIT, see
[its license](hooks/companero/LICENSE-busy-clawd)). Clawd belongs to Anthropic.

## One set of animations

The panel, the band and the message box all draw the same Clawd, with the same clothes, computer and colours. There are
47 animations: what Claude is doing, plus 23 gags (coffee, a rocket, fishing for bugs, a rubber duck, a visiting cat...) that also
turn up on the message box when there is nothing to do.

They are written in code, once each, in `hooks/companero/repertorio.ts`: a name, how long it lasts, and what is drawn at
time `t`. `hooks/companero/actuaciones.ts` says which one goes with each state and turns any of them into an animated SVG.
To export them all, with a page to look through them:

```
deno run -A --unstable-sloppy-imports tools/generar.ts out neon
```

## About the artwork

**Mascota: Clásico**, in the panel's settings, goes back to drawing from SVG files. For that this repository ships **only a
small placeholder** (an original robot drawn for this mod), used for every state. The character set I used before comes from
a community project without a redistribution licence, so it is not included.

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
  and a pause button. It fits whatever width the pane has, and goes to two columns when there is room. The panel has its own colour palettes (Neon, Violet, Forest, Warm) with a selector at the bottom.
- **Optional integrations:** context, cache and plan-limit figures come from the
  `token-weather` mod (by hamzafer) if you have it installed; without it those cards are empty.
  The file and agent buttons open other panes (`filetree`, `savvy-agents`) when those mods are present.

It pairs well with [claude-neon-rain](https://github.com/Tamara1001/claude-neon-rain), a Neon Rain app theme whose colours
match the panel's default palette, but the two are independent.

## Files

- `hooks/register.tsx`: the mod (band, replay, commands, and the data the panel shows).
- `hooks/panel.tsx`: the side panel's layout. `hooks/escena.ts`: the panoramic scene behind the mascot.
- `hooks/palettes.ts`: panel colour palettes.
- `tools/generar.ts`: exports the animations as SVG files.
- `hooks/companero/`: Clawd on the message box, from busy-clawd. `tintes.ts` maps his colours to the palettes and
  `nombres.ts` has the wardrobe in Spanish.
- `hooks/bands.ts`: stacking convention shared with other mods' bands.

## License

MIT, see [LICENSE](LICENSE). The placeholder mascot is original and covered by the same license.
`hooks/companero/` is adapted from busy-clawd, copyright (c) 2026 samyin999, also MIT.
Not affiliated with or endorsed by Anthropic.
