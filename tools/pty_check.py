#!/usr/bin/env python3
"""Ad-hoc pty capture check for the Helixert TUI: run the built binary on a
pseudo-terminal, feed it a few keys, and verify the painted screen contains
the expected text. Not committed as CI — run manually:
    blood build desktop -o helixert-tui && python3 tools/pty_check.py
"""
import os
import pty
import re
import select
import sys
import time

BIN = os.path.join(os.path.dirname(__file__), "..", "helixert-tui")


def read_all(fd, timeout=0.4):
    out = b""
    deadline = time.time() + timeout
    while time.time() < deadline:
        r, _, _ = select.select([fd], [], [], max(0, deadline - time.time()))
        if not r:
            continue
        try:
            chunk = os.read(fd, 65536)
        except OSError:
            break
        if not chunk:
            break
        out += chunk
        deadline = time.time() + timeout
    return out


def main():
    pid, fd = pty.fork()
    if pid == 0:
        os.environ["TERM"] = "xterm-256color"
        os.execv(BIN, [BIN])
        os._exit(127)
    captured = b""
    try:
        captured += read_all(fd, 1.0)  # startup + first frame
        for keys, wait in [
            (b"x", 0.4),          # select the line (level 0)
            (b"d", 0.4),          # delete it
            (b"u", 0.4),          # undo
            (b"\x0c", 0.5),       # Ctrl+L -> level picker
            (b"\x1b", 0.4),       # Escape -> close picker
            (b"/target\r", 0.6),  # search jump (harmless on level 0)
        ]:
            os.write(fd, keys)
            captured += read_all(fd, wait)
    finally:
        os.write(fd, b"\x03")  # Ctrl-C quits
        captured += read_all(fd, 0.6)
        try:
            os.waitpid(pid, 0)
        except OSError:
            pass

    text = captured.decode("utf-8", "replace")
    plain = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]|\x1b[A-Z]|\x1b\][^\x07]*\x07", "", text)

    failures = 0

    def check(cond, label):
        nonlocal failures
        if not cond:
            failures += 1
            print(f"FAIL: {label}")
        else:
            print(f"ok:   {label}")

    check("Learning to Drive" in plain, "startup frame shows level 0 name")
    check("NORMAL" in plain, "status bar shows NORMAL mode")
    check("First Steps" in plain, "header shows the world name")
    check("Select a level" in plain, "Ctrl+L opened the picker")
    check(len(captured) > 500, "binary painted a substantial frame stream")

    print("ALL OK" if failures == 0 else f"{failures} FAILURE(S)")
    sys.exit(0 if failures == 0 else 1)


if __name__ == "__main__":
    main()