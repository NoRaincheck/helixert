// Ad-hoc verification of helixert.wasm's FFI surface (hx_new/hx_press/hx_view).
// Not part of CI — run manually after a WASM build:
//   BLOOD_WASM_LD="" blood build core --target wasm32-unknown-unknown --emit cdylib -o helixert.wasm
//   node tools/verify_wasm.mjs
import { readFileSync } from "node:fs";

const wasmPath = new URL("../helixert.wasm", import.meta.url);
const bytes = readFileSync(wasmPath);
const mod = await WebAssembly.compile(bytes);
const inst = await WebAssembly.instantiate(mod, {});
const e = inst.exports;
if (typeof e.__wasm_call_ctors === "function") e.__wasm_call_ctors();

const enc = new TextEncoder();
const dec = new TextDecoder();
const OUT = 1 << 20;

function call(name, input) {
  // ABI: (NULL, 0) is a valid empty slice; only non-empty needs an alloc
  const ptr = input.length === 0 ? 0 : (e.blood_alloc(input.length, 16) >>> 0);
  if (input.length > 0 && ptr === 0) throw new Error("blood_alloc(input) failed");
  if (input.length > 0)
    new Uint8Array(e.memory.buffer, ptr, input.length).set(input);
  const outPtr = e.blood_alloc(OUT, 16) >>> 0;
  if (outPtr === 0) throw new Error("blood_alloc(out) failed");
  try {
    const ret = e[name](ptr, input.length, outPtr, OUT);
    const trap =
      typeof e.blood_last_trap_code === "function"
        ? e.blood_last_trap_code()
        : 0;
    if (ret <= 0) return { ret, trap, out: null };
    return {
      ret,
      trap,
      out: dec.decode(new Uint8Array(e.memory.buffer, outPtr, ret)),
    };
  } finally {
    if (input.length > 0) e.blood_free(ptr, input.length);
    e.blood_free(outPtr, OUT);
  }
}

let failures = 0;
function check(cond, label) {
  if (!cond) {
    failures += 1;
    console.error(`FAIL: ${label}`);
  } else {
    console.log(`ok:   ${label}`);
  }
}

// --- hx_new ---
const s0 = call("hx_new", enc.encode("0"));
check(s0.ret > 0 && s0.out.startsWith("N:"), "hx_new(0) returns state bytes");
check(call("hx_new", enc.encode("99")).ret === 0, "hx_new(99) rejected (out of range)");
check(call("hx_new", enc.encode("abc")).ret === 0, "hx_new(abc) rejected (malformed)");
check(call("hx_new", enc.encode("")).ret === 0, "hx_new() rejected (empty)");

// --- hx_view ---
const v0 = call("hx_view", enc.encode(s0.out));
check(v0.ret > 0 && v0.out.startsWith("NL:"), "hx_view starts with NL:");
check(v0.out.includes("LN:Learning to Drive"), "hx_view carries the level name");
check(v0.out.includes("WN:First Steps"), "hx_view carries the world name");
check(v0.out.includes("LI:1") && v0.out.includes("LT:5"), "hx_view carries level-in-world");
check(v0.out.includes("WK:0"), "hx_view: level 0 not won at start");

// --- hx_press: level 10 solution is a single `x` ---
let st = call("hx_new", enc.encode("10")).out;
st = call("hx_press", enc.encode(st + "\n" + "x")).out;
check(st !== null && st.length > 0, "hx_press returns new state");
const v10 = call("hx_view", enc.encode(st)).out;
check(v10.includes("WK:1"), "level 10 won after `x` (view WK:1)");

// --- hx_press: multi-byte token + search flow (level 35) ---
st = call("hx_new", enc.encode("35")).out;
for (const tok of ["/", "t", "a", "r", "g", "e", "t", "Enter"]) {
  st = call("hx_press", enc.encode(st + "\n" + tok)).out;
  check(st !== null, `hx_press(${tok}) ok`);
}
const v35 = call("hx_view", enc.encode(st)).out;
check(v35.includes("WK:1"), "level 35 won after /target Enter");

// --- state round-trips through the protocol (undo survives) ---
st = call("hx_new", enc.encode("0")).out;
for (const tok of ["x", "d", "u"]) {
  st = call("hx_press", enc.encode(st + "\n" + tok)).out;
}
const vUndo = call("hx_view", enc.encode(st)).out;
check(vUndo.includes("WK:0"), "undo after x d leaves level 0 unwon");

// --- error paths ---
check(call("hx_press", enc.encode("no-newline-here")).ret === 0, "hx_press without newline rejected");
check(call("hx_view", enc.encode("")).ret > 0, "hx_view of empty state does not trap");

// --- multi-byte insert token ---
st = call("hx_new", enc.encode("0")).out;
st = call("hx_press", enc.encode(st + "\n" + "i")).out;
st = call("hx_press", enc.encode(st + "\n" + "é")).out;
check(st !== null, "hx_press with multi-byte token ok");

console.log(failures === 0 ? "\nALL OK" : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);