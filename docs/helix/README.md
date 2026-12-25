# Vendored Helix Reference Docs

These files are verbatim copies of the official Helix editor book chapters,
vendored so the engine's behavior can be checked against the source of truth
without network access.

- Source: <https://github.com/helix-editor/helix> (`book/src/*.md`, master branch,
  fetched 2025-12-25)
- Upstream license: MPL-2.0 (the Helix book and editor are licensed under
  Mozilla Public License 2.0)
- Do not edit these files. If they drift from upstream, re-fetch instead.

| File             | Upstream path                  | Used for                                          |
| ---------------- | ------------------------------ | ------------------------------------------------- |
| `keymap.md`      | `book/src/keymap.md`           | Mode bindings, motions, operators, goto/match mode |
| `textobjects.md` | `book/src/textobjects.md`      | `mi`/`ma` text object semantics (`miw`, `aiw`, …)  |
| `surround.md`    | `book/src/surround.md`         | `ms`/`mr`/`md` surround semantics                  |

Where Helixert deliberately deviates from these docs (literal search instead of
regex, `.` repeating the last change, etc.), the deviations are listed in
`AGENTS.md` at the repository root.