// Helixert — minimal browser host for the Blood WASM engine.
//
// No engine logic lives here: the game is `helixert.wasm` (built from
// `core/`), and this file only (1) drives the stateless FFI surface
// (hx_new / hx_press / hx_view), (2) parses the `hx_view` line protocol into
// a render model, and (3) maps keydown events to engine tokens. Styling is
// all in css/main.css (ui.tokens DARK palette).

const enc = new TextEncoder();
const dec = new TextDecoder();
const OUT_CAP = 1 << 20;

// --- DOM ---

const $ = (id) => document.getElementById(id);
const editorEl = $("editor");
const instructionsEl = $("instructions");
const hudWorld = $("hud-world");
const hudLevel = $("hud-level");
const hudProgress = $("hud-progress");
const modeEl = $("mode");
const statusRight = $("status-right");
const targetPanel = $("target-panel");
const targetContent = $("target-content");
const winOverlay = $("win-overlay");
const pickerOverlay = $("picker-overlay");
const pickerGrid = $("picker-grid");

// --- WASM ---

let wasm = null;

async function loadWasm() {
  const url = new URL("helixert.wasm", document.baseURI);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`failed to load helixert.wasm: ${res.status}`);
  const mod = await WebAssembly.compile(await res.arrayBuffer());
  const inst = await WebAssembly.instantiate(mod, {});
  wasm = inst.exports;
  if (typeof wasm.__wasm_call_ctors === "function") wasm.__wasm_call_ctors();
}

function call(name, input) {
  // ABI: f(s: [u8], mut out: [u8]) -> i32 — bytes written, 0 on bad input.
  const ptr = input.length === 0 ? 0 : wasm.blood_alloc(input.length, 16);
  if (input.length > 0 && ptr === 0) throw new Error("blood_alloc failed");
  if (input.length > 0) new Uint8Array(wasm.memory.buffer, ptr, input.length).set(input);
  const outPtr = wasm.blood_alloc(OUT_CAP, 16);
  if (outPtr === 0) throw new Error("blood_alloc(out) failed");
  try {
    const ret = wasm[name](ptr, input.length, outPtr, OUT_CAP);
    if (ret <= 0) return new Uint8Array(0);
    return new Uint8Array(wasm.memory.buffer, outPtr, ret).slice();
  } finally {
    if (input.length > 0) wasm.blood_free(ptr, input.length);
    wasm.blood_free(outPtr, OUT_CAP);
  }
}

// --- view protocol ---

function unesc(s) {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && i + 1 < s.length) {
      const n = s[++i];
      if (n === "n") out += "\n";
      else if (n === "\\") out += "\\";
      else out += s[i];
    } else {
      out += s[i];
    }
  }
  return out;
}

function parseRange(s) {
  return s.split(",").map((x) => parseInt(x, 10));
}

function parseView(text) {
  const lines = text.split("\n");
  let i = 0;
  const v = {
    content: [],
    tgt: [],
    mode: 0,
    searchMode: false,
    query: "",
    count: 0,
    buffer: "",
    log: "",
    replacePending: false,
    level: 0,
    levelName: "",
    worldName: "",
    inWorld: 1,
    inWorldTotal: 5,
    instructions: "",
    cursor: { row: 0, col: 0 },
    sel: null,
    extras: [],
    matches: [],
    matchIdx: -1,
    bracket: null,
    tgtWord: null,
    won: false,
  };
  // positional: content lines, then target lines
  if (lines[0] && lines[0].startsWith("NL:")) {
    const n = parseInt(lines[0].slice(3), 10);
    i = 1;
    for (let k = 0; k < n && i < lines.length; k++, i++) v.content.push(lines[i]);
  }
  if (lines[i] && lines[i].startsWith("TL:")) {
    const k = parseInt(lines[i].slice(3), 10);
    i++;
    for (let j = 0; j < k && i < lines.length; j++, i++) v.tgt.push(lines[i]);
  }
  // tagged scalars
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith("MD:")) v.mode = parseInt(l.slice(3), 10);
    else if (l.startsWith("SM:")) v.searchMode = l.slice(3) === "1";
    else if (l.startsWith("SQ:")) v.query = unesc(l.slice(3));
    else if (l.startsWith("RP:")) v.replacePending = l.slice(3) === "1";
    else if (l.startsWith("BN:")) v.buffer = unesc(l.slice(3));
    else if (l.startsWith("CN:")) v.count = parseInt(l.slice(3), 10);
    else if (l.startsWith("LG:")) v.log = unesc(l.slice(3));
    else if (l.startsWith("LV:")) v.level = parseInt(l.slice(3), 10);
    else if (l.startsWith("LN:")) v.levelName = unesc(l.slice(3));
    else if (l.startsWith("WN:")) v.worldName = unesc(l.slice(3));
    else if (l.startsWith("LI:")) v.inWorld = parseInt(l.slice(3), 10);
    else if (l.startsWith("LT:")) v.inWorldTotal = parseInt(l.slice(3), 10);
    else if (l.startsWith("IN:")) v.instructions = unesc(l.slice(3));
    else if (l.startsWith("CR:")) v.cursor = { row: 0, col: 0, ...pair(l.slice(3)) };
    else if (l.startsWith("HS:")) v.hasSel = l.slice(3) === "1";
    else if (l.startsWith("SR:")) v.selStart = parseRange(l.slice(3));
    else if (l.startsWith("ER:")) v.selEnd = parseRange(l.slice(3));
    else if (l.startsWith("EX:")) v.extras.push(parseRange(l.slice(3)));
    else if (l.startsWith("MM:")) v.matches.push(parseRange(l.slice(3)));
    else if (l.startsWith("MI:")) v.matchIdx = parseInt(l.slice(3), 10);
    else if (l.startsWith("BR:")) v.bracket = parseRange(l.slice(3));
    else if (l.startsWith("TW:")) v.tgtWord = parseRange(l.slice(3));
    else if (l.startsWith("WK:")) v.won = l.slice(3) === "1";
  }
  if (v.hasSel && v.selStart && v.selEnd) {
    v.sel = { sr: v.selStart[0], sc: v.selStart[1], er: v.selEnd[0], ec: v.selEnd[1] };
  }
  return v;
}

function pair(s) {
  const [r, c] = parseRange(s);
  return { row: r, col: c };
}

// --- rendering ---

const MODES = ["NORMAL", "INSERT", "SELECT", "MATCH"];

function escHtml(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function inSel(sel, row, col) {
  if (row > sel.sr && row < sel.er) return true;
  if (row === sel.sr && row === sel.er) return col >= sel.sc && col < sel.ec;
  if (row === sel.sr) return col >= sel.sc;
  if (row === sel.er) return col < sel.ec;
  return false;
}

// engine columns are byte offsets; JS strings are UTF-16, so map each char
// to its byte offset before asking for its class
function classAt(v, row, col) {
  if (v.cursor.row === row && v.cursor.col === col) return "cursor";
  if (v.matchIdx >= 0 && v.matchIdx < v.matches.length) {
    const m = v.matches[v.matchIdx];
    if (m[0] === row && col >= m[1] && col < m[2]) return "match-current";
  }
  for (const e of v.extras) {
    if (e[0] === row && col >= e[1] && col < e[2]) return "match";
  }
  for (const m of v.matches) {
    if (m[0] === row && col >= m[1] && col < m[2]) return "match";
  }
  if (v.sel && inSel(v.sel, row, col)) return "selected";
  if (v.bracket && v.bracket[0] === row && v.bracket[1] === col) return "bracket";
  if (v.tgtWord && v.tgtWord[0] === row && col >= v.tgtWord[1] && col < v.tgtWord[2]) {
    return "target-word";
  }
  return "";
}

function renderLine(v, row, line) {
  const chars = Array.from(line);
  let off = 0;
  const cls = chars.map((c) => {
    const o = off;
    off += enc.encode(c).length;
    return classAt(v, row, o);
  });
  let html = "";
  let i = 0;
  while (i < chars.length) {
    let j = i;
    while (j < chars.length && cls[j] === cls[i]) j++;
    const t = escHtml(chars.slice(i, j).join(""));
    html += cls[i] ? `<span class="${cls[i]}">${t}</span>` : t;
    i = j;
  }
  if (chars.length === 0) {
    html =
      v.cursor.row === row && v.cursor.col === 0
        ? '<span class="cursor"> </span>'
        : " ";
  } else if (v.cursor.row === row && v.cursor.col >= off) {
    html += '<span class="cursor"> </span>';
  }
  return `<div class="editor-line">${html}</div>`;
}

function render(v) {
  hudWorld.textContent = v.worldName;
  hudLevel.textContent = v.levelName;
  hudProgress.textContent = `Level ${v.inWorld}/${v.inWorldTotal} · ${completedCount()} done`;

  const parts = v.instructions.split("`");
  instructionsEl.innerHTML = parts
    .map((p, i) => (i % 2 === 1 ? `<kbd>${escHtml(p)}</kbd>` : escHtml(p)))
    .join("");

  editorEl.innerHTML = v.content
    .map((line, r) => renderLine(v, r, line))
    .join("");

  if (v.tgt.length > 0) {
    targetPanel.hidden = false;
    targetContent.textContent = v.tgt.join("\n");
  } else {
    targetPanel.hidden = true;
  }

  const modeName = MODES[v.mode] ?? "NORMAL";
  modeEl.textContent = `-- ${modeName} --`;
  modeEl.className = `mode mode-${modeName.toLowerCase()}`;

  let right = "";
  if (v.searchMode) right = `/${v.query}`;
  else if (v.count > 0) right = String(v.count);
  else if (v.buffer.length > 0) right = v.buffer;
  else if (v.replacePending) right = "replace pending";
  else right = v.log;
  statusRight.textContent = right;

  winOverlay.hidden = !(v.won && !winClosed);
}

// --- progress (localStorage) ---

const PROGRESS_KEY = "helixert-progress";

function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data.completedLevels) ? data.completedLevels : [];
  } catch {
    return [];
  }
}

let completed = loadProgress();

function completedCount() {
  return completed.length;
}

function markCompleted(level) {
  if (!completed.includes(level)) {
    completed.push(level);
    try {
      localStorage.setItem(
        PROGRESS_KEY,
        JSON.stringify({ completedLevels: completed, lastSaved: Date.now() }),
      );
    } catch {
      // storage unavailable (private mode etc.) — progress stays in-memory
    }
  }
}

// --- game state ---

let state = new Uint8Array(0);
let winClosed = false;
let pickerOpen = false;

function refresh() {
  const text = dec.decode(call("hx_view", state));
  const v = parseView(text);
  render(v);
  if (v.won) markCompleted(v.level);
  return v;
}

function startLevel(idx) {
  const out = call("hx_new", enc.encode(String(idx)));
  if (out.length === 0) return;
  state = out;
  winClosed = false;
  closePicker();
  refresh();
}

function press(token) {
  const tb = enc.encode(token);
  const input = new Uint8Array(state.length + 1 + tb.length);
  input.set(state);
  input[state.length] = 0x0a;
  input.set(tb, state.length + 1);
  const out = call("hx_press", input);
  if (out.length === 0) return;
  state = out;
  refresh();
}

// --- level picker ---

function openPicker() {
  pickerGrid.innerHTML = "";
  for (let i = 0; i < 45; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn" + (completed.includes(i) ? " done" : "");
    b.textContent = String(i + 1);
    b.addEventListener("click", () => startLevel(i));
    pickerGrid.appendChild(b);
  }
  pickerOverlay.hidden = false;
  pickerOpen = true;
}

function closePicker() {
  pickerOverlay.hidden = true;
  pickerOpen = false;
}

// --- input ---

function keyToken(e) {
  switch (e.key) {
    case "Escape": return "Escape";
    case "Enter": return "Enter";
    case "Tab": return "Tab";
    case "Backspace": return "Backspace";
    case "Delete": return "Delete";
    case "ArrowLeft": return "ArrowLeft";
    case "ArrowRight": return "ArrowRight";
    case "ArrowUp": return "ArrowUp";
    case "ArrowDown": return "ArrowDown";
    default: break;
  }
  if (e.key.length === 1) return e.key;
  return null;
}

window.addEventListener("keydown", (e) => {
  if (state.length === 0) return;
  if (pickerOpen) {
    if (e.key === "Escape") closePicker();
    e.preventDefault();
    return;
  }
  const v = parseView(dec.decode(call("hx_view", state)));
  if (v.won && !winClosed) {
    if (e.key === "Enter") {
      startLevel(v.level + 1);
      e.preventDefault();
      return;
    }
    if (e.key === "Escape") {
      winClosed = true;
      winOverlay.hidden = true;
      e.preventDefault();
      return;
    }
  }
  if (e.ctrlKey || e.metaKey) {
    if (e.key === "u") {
      press("Ctrl+U");
    } else if (e.key === "l") {
      openPicker();
    } else if (e.key === "r") {
      startLevel(v.level);
    }
    e.preventDefault();
    return;
  }
  if (e.altKey && e.key === ".") {
    press("Alt-.");
    e.preventDefault();
    return;
  }
  const tok = keyToken(e);
  if (tok) {
    press(tok);
    e.preventDefault();
  }
});

$("reset-btn").addEventListener("click", () => {
  const v = parseView(dec.decode(call("hx_view", state)));
  startLevel(v.level);
});
$("levels-btn").addEventListener("click", openPicker);
$("picker-close").addEventListener("click", closePicker);
$("next-btn").addEventListener("click", () => {
  const v = parseView(dec.decode(call("hx_view", state)));
  startLevel(v.level + 1);
});
$("retry-btn").addEventListener("click", () => {
  const v = parseView(dec.decode(call("hx_view", state)));
  startLevel(v.level);
});
$("stay-btn").addEventListener("click", () => {
  winClosed = true;
  winOverlay.hidden = true;
});

// --- boot ---

async function boot() {
  try {
    await loadWasm();
  } catch (err) {
    instructionsEl.textContent = `Failed to load the engine: ${err.message}`;
    return;
  }
  startLevel(0);
  editorEl.focus();
}

boot();