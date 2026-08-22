// Helixert — Command Engine Tests
// Tests for helixCommands.js operator-pending and dot-repeat behavior.

import { describe, it } from "jsr:@std/testing/bdd";
import { assertEquals } from "jsr:@std/assert";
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
