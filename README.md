# Helixert

A browser-based game that teaches [Helix editor](https://helix-editor.com/)
keybindings through focused levels. Helix uses **noun-verb** semantics — you
select text first, then operate on it.

The core engine is written in [Blood](https://github.com/anomalyco/blood) and
compiled to WebAssembly. The browser UI is a small static host that loads the
WASM engine, so the game runs on GitHub Pages.

Inspired by [vimMaster](https://github.com/renzorlive/vimmaster).

## How to Play

```sh
# Build the Blood engine (WASM) + static site
export PATH="$HOME/.blood/bin:$PATH"
npm run build

# Serve locally
npm run dev
# Then open http://localhost:3000
```

The deployed `dist/` output is static and works on GitHub Pages.

## Blood

This repo is a Blood workspace:

- `core/` — shared engine (WASM exports + tests), used by web and native
- `desktop/` — native macOS Blood UI game (editor + Helix navigation) using the same engine
- `js/` + `index.html` + `css/` — thin static web host that loads the Blood WASM engine and projects the editor UI (same DOM/layout contract for Playwright)

```sh
export PATH="$HOME/.blood/bin:$PATH"

# Run Blood tests (workspace)
blood test

# Build web WASM engine
npm run build

# Build native macOS app
npm run build:desktop
```

## What You'll Learn

| World | Name              | Focus                          | Commands                    |
| ----- | ----------------- | ------------------------------ | --------------------------- |
| 0     | First Steps       | Basic Movement                 | `h`, `j`, `k`, `l`, `g`     |
| 1     | Navigation        | Advanced Movement              | `w`, `b`, `e`, `0`, `G`     |
| 2     | The Stock Room    | Select & Delete (Noun-Verb)    | `x`, `d`, `u`               |
| 3     | The Flavour Shelf | Replace & Swap                 | `r`, `x`, `p`               |
| 4     | The Express Lane  | Find & Till                    | `f`, `F`, `t`, `T`, `Alt-.` |
| 5     | The Order Book    | Insert Mode                    | `i`, `a`, `A`, `I`, `o`, `O`|
| 6     | The Modes Tour    | Select Mode                    | `v`, `d`, `y`, `c`, `p`     |
| 7     | Spot Check        | Search                         | `/`, `?`, `n`, `N`          |
| 8     | The Back Office   | Advanced Techniques            | `.`, `u`, `U`, `m`          |

## Helix vs Vim

Helix uses **noun-verb** order (opposite of Vim):

| Vim (verb-noun)   | Helix (noun-verb)       |
| ----------------- | ----------------------- |
| `dd` delete line  | `x` select → `d` delete |
| `dw` delete word  | `w` move → `d` delete   |
| `yy` yank line    | `x` select → `y` yank   |
| `ciw` change word | `v` select → `c` change |

## Development

```sh
npm run dev            # serve the game at http://localhost:3000
npm run build          # build Blood WASM + static dist/ for GitHub Pages
npm run test:blood     # Blood engine tests
npm run test:unit      # JS engine unit tests (node:test)
npx playwright test    # end-to-end tests
```

## Tech Stack

- [Blood](https://github.com/anomalyco/blood) engine compiled to WebAssembly
- Vanilla HTML/CSS/JavaScript (ES6 modules) UI host
- Node for development/build scripts
- Static output deployable to GitHub Pages

## Credits

- Inspired by: [vimMaster](https://github.com/renzorlive/vimmaster),
  [VimScoops](https://vimscoops.dev/game)
- Helix editor: [helix-editor.com](https://helix-editor.com/)
