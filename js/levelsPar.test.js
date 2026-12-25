// Helixert — par verification harness.
//
// Replays every level's reference solution (levels.solutions.js) through
// the real command engine and asserts that the level is completed within
// its advertised `par`. Catches: unreachable pars, broken levels, and
// engine regressions that make taught strategies impossible.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
const assertEquals = (a, b) => assert.deepStrictEqual(a, b);
import * as gs from "./gameState.js";
import * as hc from "./helixCommands.js";
import { levels } from "./levels.js";
import { solutions } from "./levels.solutions.js";
import { evaluateWinCondition } from "./winCondition.js";

function loadLevel(index) {
  const level = levels[index];
  gs.resetLevelState();
  gs.setContent([...level.initialContent]);
  gs.setMode("NORMAL");
  if (level.setup) {
    const state = { cursor: gs.getCursor() };
    level.setup(state);
    gs.setCursor(state.cursor);
  } else {
    gs.setCursor({ row: 0, col: 0 });
  }
  // mirror event-handlers.loadLevel
  gs.setDesiredCol(gs.getCursor().col);
  hc.reset();
  return level;
}

function pressToken(token) {
  const base = { ctrlKey: false, altKey: false, metaKey: false };

  // Search mode intercepts everything (like main.js does)
  if (gs.getSearchMode()) {
    return hc.executeSearchKey({ key: token, ...base });
  }

  if (token === "Escape") return hc.execute("Escape", { key: "Escape", ...base });

  if (token.startsWith("Ctrl+")) {
    const key = token.slice(5);
    return hc.execute(key, { key, ctrlKey: true, ...base });
  }

  if (token.startsWith("Alt-")) {
    const key = token.slice(4);
    return hc.execute(key, { key, altKey: true, ...base });
  }

  // Replace-pending routes single characters to executeReplace
  if (gs.getReplacePending() && token.length === 1) {
    return hc.executeReplace(token);
  }

  return hc.execute(token, { key: token, ...base });
}

/** Replay a solution; returns presses needed to win, or null if never won. */
function solve(index) {
  const level = loadLevel(index);
  for (let i = 0; i < solutions[index].length; i++) {
    pressToken(solutions[index][i]);
    if (evaluateWinCondition(level)) return i + 1;
  }
  return evaluateWinCondition(level) ? solutions[index].length : null;
}

describe("par verification — every solution wins within par", () => {
  it("every level has a solution defined", () => {
    for (let i = 0; i < levels.length; i++) {
      assertEquals(solutions[i] !== undefined, true, `level ${i} (${levels[i].name}) has no solution`);
    }
  });

  for (let i = 0; i < levels.length; i++) {
    it(`level ${i} ${levels[i].name}: solvable within par ${levels[i].par}`, () => {
      const presses = solve(i);
      assertEquals(
        presses !== null,
        true,
        `solution did not win level ${i}`,
      );
      assertEquals(
        presses <= levels[i].par,
        true,
        `level ${i} needed ${presses} presses but par is ${levels[i].par}`,
      );
    });
  }

  it("wizard value is at least the reference solution length", () => {
    for (let i = 0; i < levels.length; i++) {
      if (solutions[i] && levels[i].wizard != null) {
        assertEquals(
          solutions[i].length <= levels[i].wizard,
          true,
          `level ${i} wizard=${levels[i].wizard} < solution length ${solutions[i].length}`,
        );
      }
    }
  });
});
