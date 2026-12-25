// Blood WASM engine bridge
// Loads the Blood-compiled engine and exposes its primitives.

let wasm = null;

function getExports() {
  if (!wasm) throw new Error("Blood WASM engine not loaded");
  return wasm;
}

export async function loadBlood() {
  const url = new URL("./helixert.wasm", window.location.href);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load helixert.wasm: ${res.status}`);
  const bytes = await res.arrayBuffer();
  const mod = await WebAssembly.compile(bytes);
  const inst = await WebAssembly.instantiate(mod, {});
  wasm = inst.exports;
  if (typeof wasm.__wasm_call_ctors === "function") {
    wasm.__wasm_call_ctors();
  }
  return wasm;
}

function withLine(lineStr, fn) {
  const e = getExports();
  const enc = new TextEncoder();
  const bytes = enc.encode(lineStr);
  const ptr = e.blood_alloc(bytes.length, 1) >>> 0;
  try {
    new Uint8Array(e.memory.buffer, ptr, bytes.length).set(bytes);
    return fn(e, ptr, bytes.length);
  } finally {
    e.blood_free(ptr, bytes.length);
  }
}

export function bloodCharType(ch) {
  if (!wasm) return null;
  const code = typeof ch === "string" ? ch.charCodeAt(0) : ch;
  return wasm.hx_char_type(code) >>> 0;
}

export function bloodWordForward(line, col) {
  if (!wasm) return null;
  return withLine(line, (e, ptr, len) => e.hx_word_forward(ptr, len, col) >>> 0);
}

export function bloodWordBackward(line, col) {
  if (!wasm) return null;
  return withLine(line, (e, ptr, len) => e.hx_word_backward(ptr, len, col) >>> 0);
}

export function bloodWordEnd(line, col) {
  if (!wasm) return null;
  return withLine(line, (e, ptr, len) => e.hx_word_end(ptr, len, col) >>> 0);
}

export function bloodLinesEqual(a, b) {
  if (!wasm) return null;
  const e = getExports();
  const enc = new TextEncoder();
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  const pa = e.blood_alloc(ba.length, 1) >>> 0;
  const pb = e.blood_alloc(bb.length, 1) >>> 0;
  try {
    new Uint8Array(e.memory.buffer, pa, ba.length).set(ba);
    new Uint8Array(e.memory.buffer, pb, bb.length).set(bb);
    return (e.hx_lines_equal(pa, ba.length, pb, bb.length) >>> 0) === 1;
  } finally {
    e.blood_free(pa, ba.length);
    e.blood_free(pb, bb.length);
  }
}

export function bloodCheckCursorTarget(cr, cc, tr, tc) {
  if (!wasm) return null;
  return (getExports().hx_check_cursor_target(cr >>> 0, cc >>> 0, tr >>> 0, tc >>> 0) >>> 0) === 1;
}

export function isBloodLoaded() {
  return wasm !== null;
}
