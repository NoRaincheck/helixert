import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, "css"), { recursive: true });
fs.mkdirSync(path.join(dist, "js"), { recursive: true });

const bloodBin = path.join(process.env.HOME || "", ".blood", "bin");
const env = { ...process.env, PATH: `${bloodBin}:${process.env.PATH || ""}` };

console.log("Building Blood engine → WASM...");
execSync(
  "blood build core --target wasm32-unknown --emit cdylib -o helixert.wasm",
  { cwd: root, stdio: "inherit", env },
);

fs.copyFileSync(path.join(root, "index.html"), path.join(dist, "index.html"));
fs.copyFileSync(path.join(root, "css", "main.css"), path.join(dist, "css", "main.css"));
fs.copyFileSync(path.join(root, "helixert.wasm"), path.join(dist, "helixert.wasm"));

for (const f of fs.readdirSync(path.join(root, "js"))) {
  if (f.endsWith(".js")) {
    fs.copyFileSync(path.join(root, "js", f), path.join(dist, "js", f));
  }
}

console.log("Build complete → dist/");
