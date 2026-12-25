# Helixert Development Notes

## Helix Shortcuts vs Vim — Key Differences

This game uses **Helix-style** keybindings, NOT standard Vim. Helix uses
**noun-verb** order (select first, then operate), which is the opposite of Vim's
**verb-noun** order.

**WARNING: `dd` is NOT a valid Helix command. Never use or reference `dd` in
code, tests, or level descriptions.**

**WARNING: `$` and `^` are NOT valid Helix commands. They are Vim motions. Never
use them in code, tests, or level descriptions.** This engine follows Helix:
end-of-line is `gl`, line start is `gh`, first non-blank is `gs`.

### Command order

| Mode               | Vim (verb-noun) | Helix (noun-verb)                         |
| ------------------ | --------------- | ----------------------------------------- |
| Delete line        | `dd`            | `x` (select line) → `d` (delete)          |
| Delete word        | `dw`            | `w` (select word) → `d` (delete)          |
| Delete inside word | `diw`           | `miw` (select inside word) → `d` (delete) |
| Yank line          | `yy`            | `x` (select line) → `y` (yank)            |

### Key commands

All worlds run through the single engine in `js/helixCommands.js`.

| Action                        | Helix                                       |
| ----------------------------- | ------------------------------------------- |
| Select line                   | `x`                                         |
| Extend selection              | `x` extends an existing selection           |
| Select character range        | `v` enters SELECT mode; move to extend      |
| Delete selection              | `d` or `x` in SELECT mode                   |
| Yank selection                | `y` in SELECT mode                          |
| Change selection              | `c` (also operator-pending: `cw`, `dw`, …)  |
| Paste                         | `p`                                         |
| Replace character             | `r{char}`                                   |
| End of line / line start      | `gl` / `gh`; first non-blank is `gs`        |
| First / last line             | `gg` / `ge`; goto line N with `{N}G`        |
| Find / till character         | `f`, `F`, `t`, `T`; repeat with `Alt-.`     |
| Search                        | `/` forward, `?` backward; `n`/`N` to cycle |
| Select all                    | `%`                                         |
| Select search matches         | `s` then query                              |
| Match bracket                 | `m`                                         |
| Dot repeat                    | `.` replays the last change                 |
| Undo / Redo                   | `u` / `U`                                   |

### Blood engine

The project is a Blood workspace:
- `core/` (`helixert` namespace) — shared engine primitives compiled to WASM and used by web/native.
- `desktop/` — native macOS Blood UI app using the shared engine.
- `js/` — minimal browser host that loads `helixert.wasm`.

The Helix spec/semantics are the source of truth for behavior (not the previous JS implementation).

- Run Blood tests: `blood test`
- Build web (WASM + static dist): `npm run build`
- Build native macOS app: `npm run build:desktop`

### Testing

Run Blood engine tests with: `blood test`

Run JS unit tests with: `npm run test:unit`

Run end-to-end tests with: `npx playwright test`
