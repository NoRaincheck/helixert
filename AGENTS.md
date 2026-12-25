# Helixert Development Notes

## Source of truth

The official Helix documentation is vendored in `docs/helix/` (verbatim copies,
do not edit): `keymap.md`, `textobjects.md`, `surround.md`. When in doubt about
a keybinding or selection semantic, check those files — not Vim knowledge, not
the old JS implementation.

Helixert is a Helix-style game: **select first (noun), then operate (verb)** —
the opposite of Vim's verb-noun order.

## Never do this (Vim habits)

- `dd` is not a Helix command. Delete a line: `x` (select line) → `d` (delete).
- `$` and `^` are not motions in this engine. (In real Helix `$` is a shell
  pipe filter, `^` is unbound.) End of line is `gl`, line start is `gh`,
  first non-blank is `gs`.
- `0` is not a "column 0" motion. Digits are count prefixes only (e.g. `5j`).
- Delete word is `w` → `d`, not `dw`. Delete inside word is `miw` → `d`, not `diw`.
- Never write these in code, tests, or level descriptions.

## Key bindings (as implemented by this engine)

| Action                   | Keys                                            |
| ------------------------ | ----------------------------------------------- |
| Select line              | `x` (extends downward if already selected)      |
| Enter select mode        | `v` (motions extend the selection)              |
| Delete / yank / change   | `d` / `y` / `c` (selection, or operator-pending + motion like `dw`) |
| Insert before/after      | `i` / `a`; `I`/`A` line start/end; `o`/`O` open line |
| Replace char             | `r{char}`                                       |
| Paste                    | `p`                                             |
| Motions                  | `h j k l`, `w b e`, `f F t T` (not line-confined) |
| Line positions           | `gh` start, `gl` end, `gs` first non-blank      |
| File positions           | `gg` start, `ge` end; `{N}G`/`{N}gg` goto line N; lone `G` last line |
| Repeat last motion       | `Alt-.` (covers `f`, `t`, `m`)                  |
| Search                   | `/` forward, `?` backward; `n`/`N` next/prev match |
| Select all matches       | `s` + query (selects every match in the file)   |
| Select entire file       | `%`                                             |
| Match mode               | `m`: `mm` matching bracket, `miw`/`aiw` word text object |
| Dot repeat               | `.` replays the last change                     |
| Undo / redo              | `u` / `U`                                       |

## Deliberate deviations from Helix

Intentional — do not "fix" these back to Helix behavior without asking:

- **Search is literal**, case-sensitive substring matching, not regex
  (official Helix uses regex; all 45 levels use plain literals).
- **`.` replays the last change** (official Helix repeats the last insert only).
- **Insert-mode undo is per session**: one undo unit committed on `Esc`.
- **Lone `d`/`y`/`c` is operator-pending** (waits for a motion); there is no
  delete-char-under-cursor fallback.
- **Select mode mirrors normal mode**, including `f`/`t` extension and `g`-goto.

## Repository layout

- `core/` — Blood engine (text buffer, modes, operators, levels), compiled to
  WASM; shared by web and native.
- `desktop/` — native macOS TUI app built on `pkg/tui` + `pkg/terminal`.
- `js/` — minimal browser host that loads `helixert.wasm` (no npm deps).
- `docs/helix/` — vendored official Helix docs (read-only reference).

## Build and test

- Blood engine tests: `blood test` (add `export PATH="$HOME/.blood/bin:$PATH"` if needed)
- Build WASM: `blood build core --target wasm32-unknown-unknown --emit cdylib -o helixert.wasm`
- Build native app: `blood build desktop`
- Serve web locally: `just serve` (once the justfile lands; interim: `node server.mjs --dir dist`)