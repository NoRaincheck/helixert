// Helixert — Command Engine Tests
// Tests for helixCommands.js operator-pending and dot-repeat behavior.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
const assertEquals = (a, b) => assert.deepStrictEqual(a, b);
import * as gs from "./gameState.js";
import * as tb from "./textBuffer.js";
import * as hc from "./helixCommands.js";

// --- Helpers ---

function setupLevel(content, cursor = { row: 0, col: 0 }) {
  gs.resetLevelState();
  gs.setContent([...content]);
  gs.setMode("NORMAL");
  gs.setCursor({ ...cursor });
  hc.reset();
}

function press(key, ctrlKey = false) {
  const event = { key, ctrlKey, altKey: false, metaKey: false };
  return hc.execute(key, event);
}

function pressRealEscape() {
  const event = { key: "Escape", ctrlKey: false, altKey: false, metaKey: false };
  return hc.execute("Escape", event);
}

// --- Tests ---

describe("helixCommands", () => {
  describe("operator-pending c (change-word)", () => {
    it("cw changes a word and enters INSERT mode", () => {
      setupLevel(["X-X-X-X-X"], { row: 0, col: 0 });
      press("c");
      press("w");
      assertEquals(gs.getMode(), "INSERT");
    });

    it("cw deletes the word under cursor", () => {
      setupLevel(["X-X-X-X-X"], { row: 0, col: 0 });
      press("c");
      press("w");
      assertEquals(gs.getMode(), "INSERT");
      assertEquals(gs.getContent(), ["-X-X-X-X"]);
    });

    it("cw + type O + Esc replaces word with O", () => {
      setupLevel(["X-X-X-X-X"], { row: 0, col: 0 });
      press("c");
      press("w");
      press("O");
      pressRealEscape();
      assertEquals(gs.getContent(), ["O-X-X-X-X"]);
      assertEquals(gs.getMode(), "NORMAL");
    });

    it("dot repeat (.) repeats the cw change", () => {
      setupLevel(["X-X-X-X-X"], { row: 0, col: 0 });
      press("c");
      press("w");
      press("O");
      pressRealEscape();
      assertEquals(gs.getContent(), ["O-X-X-X-X"]);

      // Move to next X (col 2)
      press("l");
      press("l");
      assertEquals(gs.getCursor().col, 2);

      press(".");
      assertEquals(gs.getContent(), ["O-O-X-X-X"]);
    });

    it("full level: change all X to O using cw + dot repeat", () => {
      setupLevel(["X-X-X-X-X"], { row: 0, col: 0 });

      // Change first word
      press("c");
      press("w");
      press("O");
      pressRealEscape();
      assertEquals(gs.getContent(), ["O-X-X-X-X"]);

      // Move to second X and repeat
      press("l");
      press("l");
      press(".");
      assertEquals(gs.getContent(), ["O-O-X-X-X"]);

      // Move to third X and repeat
      press("l");
      press("l");
      press(".");
      assertEquals(gs.getContent(), ["O-O-O-X-X"]);

      // Move to fourth X and repeat
      press("l");
      press("l");
      press(".");
      assertEquals(gs.getContent(), ["O-O-O-O-X"]);

      // Move to fifth X and repeat
      press("l");
      press("l");
      press(".");
      assertEquals(gs.getContent(), ["O-O-O-O-O"]);
    });
  });

  describe("dot repeat with change operator", () => {
    it("repeats change on different words correctly", () => {
      setupLevel(["abc def ghi"], { row: 0, col: 0 });

      press("c");
      press("w");
      press("X");
      pressRealEscape();
      assertEquals(gs.getContent(), ["X def ghi"]);

      // Move to "def" (col 2)
      press("l");
      press("l");
      assertEquals(gs.getCursor().col, 2);

      press(".");
      assertEquals(gs.getContent(), ["X X ghi"]);
    });

    it("dot repeat does nothing when no previous change", () => {
      setupLevel(["hello"], { row: 0, col: 0 });
      const result = press(".");
      assertEquals(result.handled, true);
      assertEquals(gs.getContent(), ["hello"]);
    });
  });

  describe("operator-pending c (change-line)", () => {
    it("c then x changes the entire line", () => {
      setupLevel(["hello", "world"], { row: 0, col: 0 });
      press("c");
      press("x");
      assertEquals(gs.getMode(), "INSERT");
    });
  });

  describe("operator-pending d (delete-word)", () => {
    it("dw deletes the word under cursor", () => {
      setupLevel(["hello world foo"], { row: 0, col: 0 });
      press("d");
      press("w");
      assertEquals(gs.getContent(), [" world foo"]);
    });

    it("d then x (select-line motion) deletes the line", () => {
      setupLevel(["keep", "delete me", "keep"], { row: 1, col: 0 });
      press("d");
      press("x");
      assertEquals(gs.getContent(), ["keep", "keep"]);
    });
  });

  describe("operator-pending y (yank-word)", () => {
    it("yw yanks the word under cursor", () => {
      setupLevel(["hello world"], { row: 0, col: 0 });
      press("y");
      press("w");
      assertEquals(gs.getYankedText(), "hello");
    });
  });

  describe("select mode with cw", () => {
    it("v + w + c selects and changes a word", () => {
      setupLevel(["hello world"], { row: 0, col: 0 });
      press("v");
      assertEquals(gs.getMode(), "SELECT");
      press("w");
      press("c");
      assertEquals(gs.getMode(), "INSERT");
      assertEquals(gs.getContent(), [" world"]);
    });
  });

  describe("count with operator-pending c", () => {
    it("c2w changes two words", () => {
      setupLevel(["hello world foo"], { row: 0, col: 0 });
      press("2");
      press("c");
      press("w");
      assertEquals(gs.getMode(), "INSERT");
      assertEquals(gs.getContent(), [" foo"]);
    });
  });

  // --- Comprehensive coverage: counts on motions ---
  describe("counts on motions", () => {
    it("2l moves two right, clamped at line end", () => {
      setupLevel(["abcdef"], { row: 0, col: 0 });
      press("2");
      press("l");
      assertEquals(gs.getCursor().col, 2);
    });

    it("3h moves three left, clamped at col 0", () => {
      setupLevel(["abcdef"], { row: 0, col: 5 });
      press("3");
      press("h");
      assertEquals(gs.getCursor().col, 2);
    });

    it("2j moves down two lines", () => {
      setupLevel(["abcdef", "xy", "long line"], { row: 0, col: 3 });
      press("2");
      press("j");
      assertEquals(gs.getCursor().row, 2);
    });

    it("2k moves up two lines", () => {
      setupLevel(["a", "b", "cdefgh"], { row: 2, col: 4 });
      press("2");
      press("k");
      assertEquals(gs.getCursor().row, 0);
    });

    it("2w jumps two words forward", () => {
      setupLevel(["one two three four"], { row: 0, col: 0 });
      press("2");
      press("w");
      assertEquals(gs.getCursor().col, 8);
    });

    it("2b jumps two words backward", () => {
      setupLevel(["one two three four"], { row: 0, col: 8 });
      press("2");
      press("b");
      assertEquals(gs.getCursor().col, 0);
    });

    it("2e goes to end of second word ahead", () => {
      setupLevel(["one two three"], { row: 0, col: 0 });
      press("2");
      press("e");
      assertEquals(gs.getCursor().col, 6);
    });

    it("3x selects three lines at once", () => {
      setupLevel(["one", "two", "three", "four"], { row: 1, col: 0 });
      press("3");
      press("x");
      const sel = gs.getSelectionRange();
      assertEquals(sel.startRow, 1);
      assertEquals(sel.endRow, 3);
    });

    it("count larger than buffer clamps to last line", () => {
      setupLevel(["a", "b"], { row: 0, col: 0 });
      press("9");
      press("j");
      assertEquals(gs.getCursor().row, 1);
    });
  });

  // --- Comprehensive coverage: operator-pending matrix ---
  describe("operator-pending matrix", () => {
    it("d + e deletes up to (excluding) word-end char", () => {
      setupLevel(["foo bar baz"], { row: 0, col: 4 });
      press("d");
      press("e");
      assertEquals(gs.getContent(), ["foo r baz"]);
    });

    it("d + b deletes back to start of previous word", () => {
      setupLevel(["foo bar baz"], { row: 0, col: 4 });
      press("d");
      press("b");
      assertEquals(gs.getContent(), ["bar baz"]);
    });

    it("d + f deletes through the found char", () => {
      setupLevel(["foo bar baz"], { row: 0, col: 0 });
      press("d");
      press("f");
      press("r");
      assertEquals(gs.getContent(), [" baz"]);
    });

    it("d + t deletes up to (before) the found char", () => {
      setupLevel(["foo bar baz"], { row: 0, col: 0 });
      press("d");
      press("t");
      press("r");
      assertEquals(gs.getContent(), ["r baz"]);
    });

    it("d + g + g deletes everything up to first line", () => {
      setupLevel(["one", "two", "three"], { row: 2, col: 0 });
      press("d");
      press("g");
      press("g");
      assertEquals(gs.getContent(), [""]);
    });

    it("d + g + e deletes everything from buffer start to last line", () => {
      setupLevel(["one", "two", "three"], { row: 0, col: 0 });
      press("d");
      press("g");
      press("e");
      assertEquals(gs.getContent(), [""]);
    });

    it("d + g + l deletes to end of line", () => {
      setupLevel(["delete me now"], { row: 0, col: 0 });
      press("d");
      press("g");
      press("l");
      assertEquals(gs.getContent(), ["w"]);
    });

    it("c + e changes up to word end and enters INSERT", () => {
      setupLevel(["fill this in"], { row: 0, col: 5 });
      press("c");
      press("e");
      assertEquals(gs.getMode(), "INSERT");
      assertEquals(gs.getContent(), ["fill s in"]);
      press("x");
      pressRealEscape();
      assertEquals(gs.getContent(), ["fill xs in"]);
    });

    it("y + w yanks word, p pastes duplicate after cursor", () => {
      setupLevel(["foo bar"], { row: 0, col: 0 });
      press("y");
      press("w");
      press("p");
      assertEquals(gs.getContent(), ["ffoooo bar"]);
    });

    it("Escape cancels pending operator without changes", () => {
      setupLevel(["unchanged text"], { row: 0, col: 0 });
      press("d");
      pressRealEscape();
      press("w");
      assertEquals(gs.getContent(), ["unchanged text"]);
      assertEquals(gs.getCursor().col, 10); // w still works as plain motion
    });

    it("operator can follow Escape-cancelled operator", () => {
      setupLevel(["kill this word"], { row: 0, col: 0 });
      press("d");
      pressRealEscape();
      press("d");
      press("w");
      // dw deletes just the word chars; the space remains
      assertEquals(gs.getContent(), [" this word"]);
    });
  });

  // --- Comprehensive coverage: dot repeat variants ---
  describe("dot repeat variants", () => {
    it("dot repeats dw on subsequent words", () => {
      setupLevel(["alpha beta gamma delta"], { row: 0, col: 0 });
      press("d");
      press("w");
      assertEquals(gs.getContent(), [" beta gamma delta"]);
      press("l");
      press(".");
      assertEquals(gs.getContent(), [" gamma delta"]);
    });

    it("dot repeats r replace at current cursor", () => {
      hc.reset();
      gs.resetLevelState();
      gs.setContent(["X-X-X-X-X"]);
      gs.setMode("NORMAL");
      gs.setCursor({ row: 0, col: 0 });
      const replace = (ch) => hc.executeReplace(ch);
      press("r");
      replace("O");
      tb.moveCursor(0, 2);
      press(".");
      assertEquals(gs.getContent(), ["O-O-X-X-X"]);
    });

    it("dot replays line deletion at same position", () => {
      setupLevel(["one", "two", "three"], { row: 0, col: 0 });
      press("x");
      press("d");
      assertEquals(gs.getContent(), ["two", "three"]);
      press(".");
      assertEquals(gs.getContent(), ["three"]);
    });
  });

  // --- Comprehensive coverage: undo / redo stack behavior ---
  describe("undo/redo stack behavior", () => {
    it("multiple undos walk back through history", () => {
      setupLevel(["aaa", "bbb"], { row: 0, col: 0 });
      press("x");
      press("d");
      press("x");
      press("d");
      assertEquals(gs.getContent(), [""]);
      press("u");
      assertEquals(gs.getContent(), ["bbb"]);
      press("u");
      assertEquals(gs.getContent(), ["aaa", "bbb"]);
    });

    it("undo restores the pre-change cursor position", () => {
      setupLevel(["move then delete"], { row: 0, col: 0 });
      press("w");
      press("w");
      const before = gs.getCursor();
      press("d");
      press("w");
      press("u");
      assertEquals(gs.getCursor(), before);
    });

    it("redo with U restores undone state", () => {
      setupLevel(["keep me"], { row: 0, col: 0 });
      press("d");
      press("w");
      assertEquals(gs.getContent(), [" me"]);
      press("u");
      assertEquals(gs.getContent(), ["keep me"]);
      press("U", true);
      assertEquals(gs.getContent(), [" me"]);
    });

    it("a new edit invalidates the redo stack", () => {
      setupLevel(["first edit here"], { row: 0, col: 0 });
      press("d");
      press("w");
      press("u");
      // new change — redo stack must be discarded
      press("d");
      press("w");
      press("U", true);
      assertEquals(gs.getContent(), [" edit here"]);
    });
  });

  // --- Comprehensive coverage: paste ---
  describe("paste behavior", () => {
    it("p pastes single-line yank after cursor column", () => {
      setupLevel(["ab"], { row: 0, col: 0 });
      press("y");
      press("w");
      press("p");
      // "ab" yanked, inserted after col 0 → a + ab + b
      assertEquals(gs.getContent(), ["aabb"]);
    });

    it("p re-inserts a single deleted line inline after the cursor", () => {
      setupLevel(["one", "two", "three"], { row: 0, col: 0 });
      press("x");
      press("d");
      assertEquals(gs.getContent(), ["two", "three"]);
      press("p");
      // single-line register pastes INLINE after the cursor column:
      // "two" → t|one|wo
      assertEquals(gs.getContent(), ["tonewo", "three"]);
    });

    it("p with empty register is a no-op", () => {
      setupLevel(["same text"], { row: 0, col: 0 });
      press("p");
      assertEquals(gs.getContent(), ["same text"]);
    });
  });

  // --- Comprehensive coverage: insert-mode entry points ---
  describe("insert mode entry points", () => {
    it("a enters INSERT after cursor; at EOL stays put", () => {
      setupLevel(["hi"], { row: 0, col: 1 });
      press("a");
      assertEquals(gs.getMode(), "INSERT");
      assertEquals(gs.getCursor().col, 2);
      press("!");
      pressRealEscape();
      assertEquals(gs.getContent(), ["hi!"]);
    });

    it("I enters INSERT at first non-blank char", () => {
      setupLevel(["   indented"], { row: 0, col: 8 });
      press("I");
      assertEquals(gs.getMode(), "INSERT");
      assertEquals(gs.getCursor().col, 3);
    });

    it("A enters INSERT at end of line", () => {
      setupLevel(["end"], { row: 0, col: 0 });
      press("A");
      assertEquals(gs.getMode(), "INSERT");
      assertEquals(gs.getCursor().col, 3);
    });

    it("o opens a new line below and enters INSERT", () => {
      setupLevel(["above"], { row: 0, col: 2 });
      press("o");
      assertEquals(gs.getMode(), "INSERT");
      assertEquals(gs.getContent(), ["above", ""]);
      assertEquals(gs.getCursor(), { row: 1, col: 0 });
    });

    it("O opens a new line above and enters INSERT", () => {
      setupLevel(["below"], { row: 0, col: 1 });
      press("O");
      assertEquals(gs.getMode(), "INSERT");
      assertEquals(gs.getContent(), ["", "below"]);
      assertEquals(gs.getCursor(), { row: 0, col: 0 });
    });

    it("i enters INSERT before cursor", () => {
      setupLevel(["abc"], { row: 0, col: 1 });
      press("i");
      assertEquals(gs.getMode(), "INSERT");
      assertEquals(gs.getCursor().col, 1);
    });
  });

  // --- Comprehensive coverage: SELECT mode ---
  describe("select mode behaviors", () => {
    it("v then motions extends the selection", () => {
      setupLevel(["extend me"], { row: 0, col: 0 });
      press("v");
      press("l");
      press("l");
      const sel = gs.getSelectionRange();
      assertEquals(sel.startRow, 0);
      assertEquals(sel.startCol, 0);
      assertEquals(sel.endCol, 2);
    });

    it("v + j selects across rows", () => {
      setupLevel(["one", "two", "three"], { row: 0, col: 1 });
      press("v");
      press("j");
      const sel = gs.getSelectionRange();
      assertEquals(sel.startRow, 0);
      assertEquals(sel.endRow, 1);
    });

    it("v + d deletes the selection", () => {
      setupLevel(["cut this"], { row: 0, col: 0 });
      press("v");
      press("l");
      press("l");
      press("l");
      press("l");
      press("d");
      assertEquals(gs.getContent(), ["this"]);
    });

    it("v + y yanks, p pastes after selection start", () => {
      setupLevel(["copy me"], { row: 0, col: 0 });
      press("v");
      press("l");
      press("l");
      press("l");
      press("y");
      press("p");
      // yanked "cop"; cursor sits at col 3 after extending, so p pastes
      // after "copy": copy|cop| me
      assertEquals(gs.getContent(), ["copycop me"]);
    });

    it("Escape exits SELECT and clears selection", () => {
      setupLevel(["clear me"], { row: 0, col: 0 });
      press("v");
      press("l");
      pressRealEscape();
      assertEquals(gs.getMode(), "NORMAL");
      assertEquals(gs.hasSelection(), false);
    });
  });

  // --- Comprehensive coverage: select all (%), search nav ---
  describe("select all and search navigation", () => {
    it("% selects the entire buffer and d empties it", () => {
      setupLevel(["all", "of", "it"], { row: 1, col: 1 });
      press("%");
      const sel = gs.getSelectionRange();
      assertEquals(sel.startRow, 0);
      assertEquals(sel.endRow, 2);
      press("d");
      assertEquals(gs.getContent(), [""]);
    });

    it("n cycles matches forward and wraps", () => {
      setupLevel(["hit here hit"], { row: 0, col: 0 });
      press("/");
      gs.setSearchMatches([
        { row: 0, start: 0, end: 3 },
        { row: 0, start: 10, end: 13 },
      ]);
      gs.setCurrentMatchIndex(0);
      press("n");
      assertEquals(gs.getCursor(), { row: 0, col: 10 });
      press("n");
      assertEquals(gs.getCursor(), { row: 0, col: 0 });
    });

    it("N cycles backward", () => {
      setupLevel(["hit here hit"], { row: 0, col: 0 });
      press("?");
      gs.setSearchMatches([
        { row: 0, start: 0, end: 3 },
        { row: 0, start: 10, end: 13 },
      ]);
      gs.setCurrentMatchIndex(1);
      press("N");
      assertEquals(gs.getCursor(), { row: 0, col: 0 });
    });

    it("search flags usedSearch for level validation", () => {
      setupLevel(["find me"], { row: 0, col: 0 });
      press("/");
      assertEquals(gs.getUsedSearch(), true);
      assertEquals(gs.getUsedSearchInLevel(), true);
    });
  });

  // --- Comprehensive coverage: edge cases ---
  describe("edge cases", () => {
    it("deleting the only remaining content leaves one empty line", () => {
      setupLevel(["only"], { row: 0, col: 0 });
      press("x");
      press("d");
      assertEquals(gs.getContent(), [""]);
      assertEquals(tb.getLineCount(), 1);
    });

    it("bare 0 moves to col 0 instead of being treated as count", () => {
      setupLevel(["start here"], { row: 0, col: 5 });
      press("0");
      assertEquals(gs.getCursor().col, 0);
    });

    it("unknown g sequence is discarded and next key works normally", () => {
      setupLevel(["still normal"], { row: 0, col: 6 });
      press("g");
      press("z");
      press("h");
      assertEquals(gs.getCursor().col, 5);
    });

    it("replace at end-of-line position does nothing", () => {
      setupLevel(["abc"], { row: 0, col: 3 });
      hc.executeReplace("z");
      assertEquals(gs.getContent(), ["abc"]);
      assertEquals(gs.getReplacePending(), false);
    });

    it("cursor clamps to valid range after line deletions", () => {
      setupLevel(["a", "b", "c"], { row: 2, col: 0 });
      press("x");
      press("d");
      const c = gs.getCursor();
      assertEquals(c.row <= tb.getLineCount() - 1, true);
    });

    it("two-row x+j delete merges rows; paste restores the text", () => {
      setupLevel(["precious", "filler", ""], { row: 0, col: 0 });
      // x selects row 0; j extends to row 1 col 0 — because the selection
      // does not span full lines it takes the merge path: rows join into
      // "precious" + empty remainder
      press("x");
      press("j");
      press("d");
      // the partial-line selection collapses rows 0-1, leaving the tail
      assertEquals(gs.getContent(), ["filler", ""]);
      // paste the deleted text back on the empty row
      press("p");
      assertEquals(gs.getContent(), ["filler", "precious"]);
    });
  });

  describe("helix compliance: redo with U", () => {
    it("plain U redoes the last undone change", () => {
      setupLevel(["line one", "line two"], { row: 0, col: 0 });
      press("x");
      press("d");
      assertEquals(gs.getContent(), ["line two"]);
      press("u");
      assertEquals(gs.getContent(), ["line one", "line two"]);
      press("U");
      assertEquals(gs.getContent(), ["line two"]);
    });

    it("Ctrl+U still works as a redo alias", () => {
      setupLevel(["abc"], { row: 0, col: 0 });
      press("x");
      press("d");
      assertEquals(gs.getContent(), [""]);
      press("u");
      assertEquals(gs.getContent(), ["abc"]);
      press("U", true);
      assertEquals(gs.getContent(), [""]);
    });
  });

  describe("helix compliance: G goto line", () => {
    it("G without count goes to the last line", () => {
      setupLevel(["a", "b", "c"], { row: 0, col: 0 });
      press("g");
      press("G");
      assertEquals(gs.getCursor(), { row: 2, col: 0 });
    });

    it("3G goes to line 3", () => {
      setupLevel(["a", "b", "c", "d", "e"], { row: 0, col: 0 });
      press("3");
      press("g");
      press("G");
      assertEquals(gs.getCursor(), { row: 2, col: 0 });
    });

    it("G with out-of-range count clamps to last line", () => {
      setupLevel(["a", "b"], { row: 0, col: 0 });
      press("9");
      press("g");
      press("G");
      assertEquals(gs.getCursor(), { row: 1, col: 0 });
    });
  });

  describe("helix compliance: Alt-. repeats last find motion", () => {
    function pressAltDot() {
      const event = { key: ".", ctrlKey: false, altKey: true, metaKey: false };
      return hc.execute(".", event);
    }

    it("repeats f forward", () => {
      setupLevel(["hello world hello"], { row: 0, col: 0 });
      press("f");
      press("o");
      assertEquals(gs.getCursor().col, 4);
      pressAltDot();
      assertEquals(gs.getCursor().col, 7);
    });

    it("repeats t forward", () => {
      setupLevel(["hello world hello"], { row: 0, col: 0 });
      press("t");
      press("o");
      assertEquals(gs.getCursor().col, 3);
      pressAltDot();
      assertEquals(gs.getCursor().col, 6);
    });

    it("repeats F backward", () => {
      setupLevel(["abcabc"], { row: 0, col: 5 });
      press("F");
      press("b");
      assertEquals(gs.getCursor().col, 4);
      pressAltDot();
      assertEquals(gs.getCursor().col, 1);
    });

    it("plain dot still does dot-repeat, not find repeat", () => {
      setupLevel(["aa aa"], { row: 0, col: 0 });
      press("f");
      press("a");
      pressAltDot();
      assertEquals(gs.getCursor().col, 3);
      press(".");
      // No last change recorded — content and cursor unchanged
      assertEquals(gs.getCursor().col, 3);
      assertEquals(gs.getContent(), ["aa aa"]);
    });
  });

  describe("helix compliance: repeated x extends selection", () => {
    it("second x extends selection to the next line", () => {
      setupLevel(["one", "two", "three"], { row: 0, col: 0 });
      press("x");
      assertEquals(gs.getSelectionRange().endRow, 0);
      press("x");
      assertEquals(gs.getSelectionRange().endRow, 1);
      assertEquals(gs.getSelectionRange().startRow, 0);
      press("x");
      assertEquals(gs.getSelectionRange().endRow, 2);
    });

    it("extended selection deletes multiple lines", () => {
      setupLevel(["one", "two", "three"], { row: 0, col: 0 });
      press("x");
      press("x");
      press("d");
      assertEquals(gs.getContent(), ["three"]);
    });

    it("extension clamps at the last line", () => {
      setupLevel(["one", "two"], { row: 0, col: 0 });
      press("x");
      press("x");
      press("x");
      press("x");
      assertEquals(gs.getSelectionRange().endRow, 1);
    });
  });

  describe("helix compliance: gh goes to col 0, gs to first non-blank", () => {
    it("gh goes to column 0 even on indented lines", () => {
      setupLevel(["   indented"], { row: 0, col: 6 });
      press("g");
      press("h");
      assertEquals(gs.getCursor().col, 0);
    });

    it("gs goes to the first non-whitespace character", () => {
      setupLevel(["   indented"], { row: 0, col: 6 });
      press("g");
      press("s");
      assertEquals(gs.getCursor().col, 3);
    });
  });
});
