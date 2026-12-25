// Helixert — Main Entry Point

import * as gs from "./gameState.js";
import * as hc from "./helixCommands.js";
import { loadBlood } from "./blood.js";
import { hideCelebration, hideModal, initializeDOM } from "./ui-components.js";
import {
  checkWinCondition,
  loadLevel,
  loadSavedProgress,
  nextLevel,
  resetLevel,
  restartGame,
  updateUI,
} from "./event-handlers.js";

// --- Initialize ---
document.addEventListener("DOMContentLoaded", async () => {
  try {
    await loadBlood();
  } catch (err) {
    console.error("Failed to load Blood engine:", err);
    const status = document.getElementById("status-bar");
    if (status) status.textContent = "BLOOD ENGINE FAILED TO LOAD";
    return;
  }

  initializeDOM();
  loadSavedProgress();
  loadLevel(0);

  // --- Keyboard handler ---
  document.addEventListener("keydown", (e) => {
    // Don't handle if modal is visible and user presses Enter
    const modal = document.getElementById("modal");
    if (modal && !modal.classList.contains("pointer-events-none")) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        nextLevel();
        return;
      }
    }

    // Don't handle if celebration is visible
    const celebration = document.getElementById("celebration");
    if (celebration && !celebration.classList.contains("hidden")) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        restartGame();
        return;
      }
    }

    // Ignore if in search mode — handled separately
    if (gs.getSearchMode()) {
      handleSearchKey(e);
      return;
    }

    // Handle replace pending
    if (gs.getReplacePending()) {
      e.preventDefault();
      hc.executeReplace(e.key);
      updateUI();
      checkWinCondition();
      return;
    }

    // Main command dispatch
    e.preventDefault();
    const result = hc.execute(e.key, e);

    if (result?.searchMode) {
      // Entered search mode — show prompt
      updateUI();
      return;
    }

    updateUI();
    checkWinCondition();
  });

  // --- Level button clicks ---
  const levelSelection = document.getElementById("level-selection");
  if (levelSelection) {
    levelSelection.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-level]");
      if (btn) {
        const idx = parseInt(btn.dataset.level);
        hideModal();
        hideCelebration();
        loadLevel(idx);
      }
    });
  }

  // --- Reset button ---
  const resetBtn = document.getElementById("reset-btn");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      hideModal();
      resetLevel();
    });
  }

  // --- Next level button ---
  const nextBtn = document.getElementById("next-level-btn");
  if (nextBtn) {
    nextBtn.addEventListener("click", () => nextLevel());
  }

  // --- Celebration restart ---
  const restartBtn = document.getElementById("celebration-restart");
  if (restartBtn) {
    restartBtn.addEventListener("click", () => restartGame());
  }

  // --- Auto-focus editor ---
  const editorInput = document.getElementById("editor-input");
  if (editorInput) {
    editorInput.focus();
  }
});

// --- Search mode key handler ---
function handleSearchKey(e) {
  e.preventDefault();
  const { checkWin } = hc.executeSearchKey(e);
  updateUI();
  if (checkWin) checkWinCondition();
}

