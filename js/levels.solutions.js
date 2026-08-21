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
  0: ["9", "j", "4", "l"], // (1,5) -> (5,9)
  1: ["3", "8", "l"], // col 0 -> col 38
  2: ["w", "w", "w", "w"], // S -> 4th T
  3: ["j", "w", "w", "w"],
  4: ["3", "j", "g", "l"], // row 3, end of line
  5: ["2", "j", "2", "w"], // "dog"
  6: ["g", "e"], // last line
  7: ["w", "w"], // inside "destination"
  8: ["2", "j", "4", "w"], // "line"
  9: ["2", "j", "2", "w"], // "iota"

  // World 2 — line selection & delete
  10: ["x"],
  11: ["x", "d"],
  12: ["x", "d", "j", "x", "d"], // delete both expired rows
  13: ["d", "4", "l"], // delete the four bangs
  14: ["x", "d", "u"], // delete then undo
  15: ["r", "u"], // fix qyick -> quick

  // World 3 — replace, select, operators
  16: ["r", "O", "l", "r", "O", "l", "r", "O", "l", "r", "O", "l", "r", "O"],
  17: ["v", "l", "d", "p"], // swap AB -> BA
  18: ["r", " ", "d", "l", "l"], // foo---bar -> foo bar
  19: ["c", "w", "x", "x", "x", "Escape", "w", "c", "w", "y", "y", "y", "Escape"],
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
  29: ["x"], // banannas -> bananas
  30: ["d", "5", "l"], // delete TARGET
  31: ["y", "w", "g", "l", "p"], // hello world -> hello worldhello
  32: ["x", "d"],
  33: ["d", "f", "]"], // delete [this text]
  34: ["c", "w", "n", "e", "w", "Escape", "f", "o", ".", "Escape"],

  // World 6 — search (routed through the engine's search handler)
  35: ["?", "t", "a", "r", "g", "e", "t", "Enter"],
  36: ["j", "j"],
  37: ["g", "g"],
  38: ["j", "x", "d"],
  39: ["2", "j", "w", "w"],

  // World 7 — dot repeat, undo/redo, match, counts
  40: ["c", "w", "O", "Escape", "w", ".", "Escape", "w", ".", "Escape", "w", ".", "Escape", "w", ".", "Escape"],
  41: ["c", "w", "C", "h", "a", "n", "g", "e", "d", "Escape", "u", "Ctrl+U"],
  42: ["m", "m"],
  43: ["G", "w", "w", "l"],

  // World 8 — finale
  44: ["l", "l", "i", "i", "Escape", "f", "a", "l", "a", "e", "Escape"],
};
