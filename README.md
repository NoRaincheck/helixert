# Helixert

A game that teaches [Helix editor](https://helix-editor.com/) keybindings
through focused levels. Helix uses **select-first** semantics — you pick text
with a noun, then operate on it with a verb.

One engine, two hosts:

- the engine lives in `core/`, written in
  [Blood](https://github.com/anomalyco/blood), with true Helix semantics per
  the [official docs](docs/helix/)
- the **web** host (`js/host.js`) is a dependency-free static page that loads
  the engine compiled to WebAssembly — deployable to GitHub Pages
- the **desktop** host (`desktop/`) is a native terminal UI built on
  `pkg/tui` + `pkg/terminal`, sharing the same engine in-process

Both hosts render the same semantic view model and use the same `ui.tokens`
DARK palette, so they look like one design.

Inspired by [vimMaster](https://github.com/renzorlive/vimmaster).

## How to Play

```sh
export PATH="$HOME/.blood/bin:$PATH"

# web: build the static site and serve it
just web
just serve          # http://localhost:8000

# desktop: build and run the terminal UI
just desktop
./helixert-tui
```

## Repository layout

- `core/` — the engine: buffer ops, modes, operators, search, 45 levels,
  history; plus the WASM FFI surface (`hx_new`/`hx_press`/`hx_view`) and the
  semantic view model shared by both hosts
- `desktop/` — native TUI host on `pkg/tui` (headless-tested with `TestApp`)
- `js/` + `index.html` + `css/` — minimal web host: FFI driver, view-protocol
  parser, keydown→token mapping; no dependencies, no engine logic
- `docs/helix/` — vendored official Helix docs (read-only reference)
- `tools/` — ad-hoc verification scripts (WASM FFI, pty capture, web smoke)

## Build and test

Everything goes through [`just`](https://github.com/casey/just); there is no
npm step.

```sh
just check    # typecheck the workspace
just test     # engine + TUI host tests (blood test)
just wasm     # build helixert.wasm
just desktop  # build helixert-tui
just web      # assemble dist/ for GitHub Pages
just serve    # serve dist/ on :8000
just verify   # ad-hoc WASM FFI end-to-end check
just pty      # ad-hoc pty capture check of the TUI
```

## What You'll Learn

| World | Name              | Focus                       | Commands                     |
| ----- | ----------------- | --------------------------- | ---------------------------- |
| 0     | First Steps       | Basic Movement              | `h`, `j`, `k`, `l`, `g`      |
| 1     | Navigation        | Advanced Movement           | `w`, `b`, `e`, counts, `G`   |
| 2     | The Stock Room    | Select & Delete (noun-verb) | `x`, `d`, `u`                |
| 3     | The Flavour Shelf | Replace & Swap              | `r`, `x`, `p`                |
| 4     | The Express Lane  | Find & Till                 | `f`, `F`, `t`, `T`, `Alt-.`  |
| 5     | The Order Book    | Insert Mode                 | `i`, `a`, `A`, `I`, `o`, `O` |
| 6     | The Modes Tour    | Select Mode                 | `v`, `d`, `y`, `c`, `p`      |
| 7     | Spot Check        | Search                      | `/`, `?`, `n`, `N`, `s`      |
| 8     | The Back Office   | Advanced Techniques         | `.`, `u`, `U`, `m`           |

## Helix vs Vim

Helix selects first, then operates (opposite of Vim's verb-noun order):

| Vim (verb-noun)   | Helixert (noun-verb)    |
| ----------------- | ----------------------- |
| `dd` delete line  | `x` select → `d` delete |
| `dw` delete word  | `w` move → `d` delete   |
| `yy` yank line    | `x` select → `y` yank   |
| `ciw` change word | `m` `i` `w` → `c`       |

Deliberate deviations (literal search, dot replays the last change,
per-session insert undo, operator-pending `d`/`y`/`c`, …) are documented in
[AGENTS.md](AGENTS.md).

## Tech Stack

- [Blood](https://github.com/anomalyco/blood) engine compiled to WebAssembly
  and linked natively
- `pkg/tui` + `pkg/terminal` for the desktop terminal UI
- Vanilla HTML/CSS/JS for the web host (no runtime dependencies)
- `just` for builds; static output deployable to GitHub Pages

## Credits

- Inspired by: [vimMaster](https://github.com/renzorlive/vimmaster),
  [VimScoops](https://vimscoops.dev/game)
- Helix editor: [helix-editor.com](https://helix-editor.com/)