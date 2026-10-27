#!/usr/bin/env python3
"""Measure an embedded Diskette binary: size, start times, cwd handling and one MCP tool call."""
import json
import os
import statistics
import subprocess
import sys
import tempfile
import time

binary = os.path.abspath(sys.argv[1])

repo = os.path.realpath(tempfile.mkdtemp(prefix="diskette-repo-"))
ticket_dir = os.path.join(repo, "docs", "dev", "todo", "DEV-0001")
os.makedirs(ticket_dir)
with open(os.path.join(ticket_dir, "DEV-0001-ticket-cache-the-config.md"), "w") as f:
    f.write("---\ntitle: Cache the config\npriority: High\n---\n\nBody.\n")

storage = tempfile.mkdtemp(prefix="diskette-storage-")
for sub in ("framework/cache/data", "framework/views", "logs"):
    os.makedirs(os.path.join(storage, sub))

env = dict(os.environ, DISKETTE_CWD=repo, DISKETTE_STORAGE_PATH=storage)


def run(*args, stdin=None, timeout=300):
    started = time.perf_counter()
    try:
        done = subprocess.run([binary, *args], cwd=repo, env=env, input=stdin, capture_output=True, text=True, timeout=timeout)
        out = done.stdout
        if done.returncode != 0:
            print(f"{' '.join(args)} exited {done.returncode}: {done.stderr[-500:]}", file=sys.stderr)
    except subprocess.TimeoutExpired as expired:
        out = expired.stdout or ""
        out = out.decode() if isinstance(out, bytes) else out
    return out, (time.perf_counter() - started) * 1000


def warm_median(runs=10):
    return statistics.median(run("php-cli", "artisan", "tickets")[1] for _ in range(runs))


print(f"size_mb {os.path.getsize(binary) / 1_000_000:.1f}")

out, first_ms = run("php-cli", "artisan", "tickets")
print(f"first_run_ms {first_ms:.0f}")
print(f"lists_fixture {'DEV-0001' in out}")
print(f"warm_median_ms {warm_median():.0f}")

run("php-cli", "artisan", "optimize")
print(f"optimized_warm_median_ms {warm_median():.0f}")

cwd, _ = run("php-cli", "-r", "echo getcwd();")
print(f"native_cwd_is_repo {os.path.realpath(cwd.strip() or '/') == repo}")

messages = [
    {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "spike", "version": "0"}}},
    {"jsonrpc": "2.0", "method": "notifications/initialized"},
    {"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "ticket_search", "arguments": {}}},
]
mcp, _ = run("php-cli", "artisan", "mcp:start", "diskette", stdin="".join(json.dumps(m) + "\n" for m in messages), timeout=20)
print(f"mcp_tool_call_ok {'Cache the config' in mcp}")
