// Helixert — pure win-condition evaluation.
//
// Extracted from event-handlers.js so tests (and future features) can
// evaluate whether a level is completed WITHOUT DOM side effects.
// event-handlers.checkWinCondition() wraps this with progress-saving,
// flash and celebration side effects.

import * as gs from "./gameState.js";
import * as tb from "./textBuffer.js";

export function evaluateWinCondition(level) {
  if (!level) return false;

  if (level.target) {
    const cursor = gs.getCursor();
    if (level.targetWord) {
      const range = tb.getWordRangeAt(level.target.row, level.target.col);
      return Boolean(
        range && cursor.row === level.target.row &&
          cursor.col >= range.start && cursor.col < range.end,
      );
    }
    return cursor.row === level.target.row && cursor.col === level.target.col;
  }

  if (level.targetText) {
    const content = gs.getContent();
    return content[level.targetText.line] === level.targetText.text &&
      gs.getMode() === "NORMAL";
  }

  if (level.targetContent) {
    return tb.isComplete(level.targetContent);
  }

  if (level.validation) {
    return Boolean(
      level.validation({
        content: gs.getContent(),
        cursor: gs.getCursor(),
        mode: gs.getMode(),
        usedSelectLine: gs.getUsedSelectLine(),
        usedSelectMode: gs.getUsedSelectMode(),
        usedInsertMode: gs.getUsedInsertMode(),
        usedSearch: gs.getUsedSearch(),
        usedFindChar: gs.getUsedFindChar(),
      }),
    );
  }

  return false;
}
