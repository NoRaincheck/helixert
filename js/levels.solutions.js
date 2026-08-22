// Helixert — reference solutions for every level.
//
// Each solution is the minimal key sequence (as an array of key tokens)
// that completes the level, used by levelsPar.test.js to verify that
// every level's `par` is reachable. Token conventions:
//   - single characters are plain keypresses ("x", "d", "w", " ", "1")
//   - "Escape" / "Enter" / "Backspace" are special keys
//   - "Ctrl+U" style tokens send the key with ctrlKey held
//   - "Alt-." style tokens send the key with altKey held
//   - while SEARCH mode is active every token is routed to the engine's
//     search handler (so "/ t a r g e t Enter" just works)

export const solutions = {
  // World 1 — motions
  0: ["9", "j", "9", "l"], // (1,5) -> (5,9); j resets to col 0
  1: ["g", "l"], // gl jumps straight to line end (col 38)
  2: ["1", "6", "l"], // w hops dot-runs; count-l is precise
  3: ["j", "g", "l"], // j resets to col 0, gl jumps to line end (the last T)
  4: ["3", "j", "g", "l"], // row 3, end of line
  5: ["2", "j", "2", "w"], // "dog"
  6: ["g", "e"], // last line
  7: ["w", "w", "w"], // inside "of"
  8: ["2", "j", "g", "l"], // j resets to col 0; gl jumps to line end ("line")
  9: ["2", "j", "2", "w"], // "iota"

  // World 2 — line selection & delete
  10: ["x"],
  11: ["x", "d"],
  12: ["x", "d", "j", "x", "d"], // delete both expired rows
  13: ["c", "e", "Delete"], // ce eats up to the last !, Delete removes the straggler
  14: ["x", "d", "u"], // delete then undo
  15: ["r", "u"], // fix qyick -> quick

  // World 3 — replace, select, operators
  16: ["%", "c", "O", "-", "O", "-", "O", "-", "O", "-", "O"], // select all, change, retype
  17: ["v", "l", "d", "p"], // swap AB -> BA
  18: ["c", "e", " ", "Delete"], // ce eats the dashes, insert space, drop the last one
  19: ["c", "w", "x", "x", "x", "Escape", "w", "w", "c", "w", "y", "y", "y"], // aaa->xxx, skip bbb, ccc->yyy
  20: ["f", "@"],
  21: ["F", "("],
  22: ["t", ")"],
  23: ["f", "a", "i", "o", "l", "Escape"], // chocate -> chocolate
  24: ["f", "h", "a", "i", "Escape", "f", "h", "a", "i", "Escape", "f", "h", "a", "i", "Escape"],

  // World 4/5 — insert mode & selection editing
  25: ["A", " ", "i", "s", " ", "a", "w", "e", "s", "o", "m", "e", "!", "Escape"],
  26: ["A", " ", "4", "2", "Escape"],
  27: ["o", "n", "e", "w", " ", "l", "i", "n", "e", "Escape"],
  28: ["I", "T", "O", "D", "O", ":", " ", "Escape"],
  29: ["l", "v", "l", "d"], // select the extra n and delete it
  30: ["d", "w"], // TARGET is its own word
  31: ["y", "w", "g", "l", "p"], // hello world -> hello worldhello
  32: ["x", "d"],
  33: ["d", "f", "]"], // delete [this text]
  34: ["c", "w", "n", "e", "w", "Escape", "f", "o", ".", "Escape"],

  // World 6 — search (routed through the engine's search handler)
  35: ["g", "g", "9", "l"], // gg to top, count-l to col 9
  36: ["j", "j"],
  37: ["g", "g"],
  38: ["j", "x", "d"],
  39: ["2", "j", "w", "w"],

  // World 7 — dot repeat, undo/redo, match, counts
  40: ["%", "s", "X", "Enter", "c", "O", "Escape", "n", ".", "n", ".", "n", ".", "n", "."], // change first X, then n + dot across stale matches
  41: ["c", "w", "C", "h", "a", "n", "g", "e", "d", "Escape", "u", "Ctrl+U"],
  42: ["m"], // single jump to the matching paren
  43: ["g", "G", "1", "1", "l"], // gG to last line, count-l to col 11

  // World 8 — finale
  44: ["l", "l", "i", "i", "Escape", "f", "a", "l", "a", "e"], // helx->helix, then find 'a' and append the missing e
};
