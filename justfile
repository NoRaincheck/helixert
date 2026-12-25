# Helixert — build system. No npm: everything here is `blood` + plain shell.
# Requires blood on PATH (https://github.com/anomalyco/blood) and, for the
# WASM target, lld/clang.

default:
    @just --list

# Typecheck the whole workspace
check:
    blood check --all-errors

# Engine + TUI host tests
test:
    blood test

# Build the engine to WASM (consumed by the web host)
wasm:
    blood build core --target wasm32-unknown-unknown --emit cdylib -o helixert.wasm

# Build the native TUI app
desktop:
    blood build desktop -o helixert-tui

# Assemble the static web app into dist/ (GitHub Pages artifact)
web: wasm
    rm -rf dist
    mkdir -p dist/js dist/css
    cp index.html dist/
    cp helixert.wasm dist/
    cp css/main.css dist/css/
    cp js/host.js dist/js/

# Serve dist/ on http://localhost:8000
serve: web
    @echo "serving http://localhost:8000 (ctrl-c to stop)"
    @cd dist && python3 -m http.server 8000

# Ad-hoc end-to-end check of the WASM FFI surface (node tools/verify_wasm.mjs)
verify: wasm
    node tools/verify_wasm.mjs

# Ad-hoc pty capture check of the TUI against the built binary
pty: desktop
    python3 tools/pty_check.py