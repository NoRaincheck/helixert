// Ad-hoc smoke test for js/host.js: runs the real host module under a minimal
// DOM shim in node, drives keydown events, and checks the rendered output.
// Not part of CI — run after `just web`:
//   node tools/smoke_web.mjs
import { readFileSync } from "node:fs";

const wasmPath = new URL("../dist/helixert.wasm", import.meta.url);
const hostPath = new URL("../dist/js/host.js", import.meta.url);
const wasmBytes = readFileSync(wasmPath);

// --- DOM shim ---

const els = {};
function makeEl(id) {
  return {
    id,
    textContent: "",
    innerHTML: "",
    hidden: false,
    className: "",
    children: [],
    handlers: {},
    addEventListener(ev, fn) {
      this.handlers[ev] = fn;
    },
    appendChild(c) {
      this.children.push(c);
    },
    focus() {},
  };
}
const winHandlers = {};
globalThis.document = {
  baseURI: "http://localhost:8000/",
  getElementById: (id) => els[id] ?? (els[id] = makeEl(id)),
  createElement: (tag) => makeEl(tag),
};
globalThis.window = {
  addEventListener: (ev, fn) => {
    winHandlers[ev] = fn;
  },
};
globalThis.localStorage = {
  store: {},
  getItem(k) {
    return this.store[k] ?? null;
  },
  setItem(k, v) {
    this.store[k] = v;
  },
};
globalThis.fetch = async () => ({
  ok: true,
  arrayBuffer: async () => wasmBytes.buffer.slice(0, wasmBytes.byteLength),
});

let failures = 0;
function check(cond, label) {
  if (!cond) {
    failures += 1;
    console.error(`FAIL: ${label}`);
  } else {
    console.log(`ok:   ${label}`);
  }
}

function keydown(key, opts = {}) {
  winHandlers.keydown({
    key,
    ctrlKey: opts.ctrl ?? false,
    altKey: opts.alt ?? false,
    metaKey: false,
    preventDefault() {},
  });
}

// --- boot ---

await import(hostPath);
await new Promise((r) => setTimeout(r, 50)); // let boot() finish

check(els.instructions.innerHTML.includes("Use "), "instructions rendered");
check(els.instructions.innerHTML.includes("<kbd>h</kbd>"), "backtick chips become <kbd>");
check(els.mode.textContent === "-- NORMAL --", "status bar starts in NORMAL");
check(els["hud-level"].textContent.includes("Learning to Drive"), "HUD shows level 0");
check(els.editor.innerHTML.includes("Move with h(left)"), "editor shows level 0 content");

// selection highlight appears after `x`
keydown("x");
check(els.editor.innerHTML.includes('class="selected"'), "x paints the selection");
check(els.mode.textContent === "-- NORMAL --", "x stays in NORMAL (noun)");
keydown("d");
keydown("u");
check(els.editor.innerHTML.includes("Move with h(left)"), "x d u restores the line");

// cursor block present
check(els.editor.innerHTML.includes('class="cursor"'), "cursor block rendered");

// --- picker + win flow via level 10 ---

keydown("l", { ctrl: true });
check(els["picker-overlay"].hidden === false, "Ctrl+L opens the picker");
check(els["picker-grid"].children.length === 45, "picker has 45 level buttons");
els["picker-grid"].children[10].handlers.click(); // level 11 (0-based 10)
check(els["picker-overlay"].hidden === true, "picking a level closes the picker");
check(els["hud-level"].textContent.includes("Select a Line"), "jumped to level 10");

keydown("x"); // wins level 10 in one key
check(els["win-overlay"].hidden === false, "win overlay shows after x");
const saved = JSON.parse(globalThis.localStorage.getItem("helixert-progress"));
check(saved.completedLevels.includes(10), "progress records the win");

keydown("Enter");
check(els["hud-level"].textContent.includes("Restock Run"), "Enter advances to level 11");

// search prompt
keydown("/");
keydown("t");
check(els["status-right"].textContent === "/t", "search prompt shows /t");
keydown("Escape");

console.log(failures === 0 ? "\nALL OK" : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);