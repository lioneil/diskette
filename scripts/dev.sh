#!/usr/bin/env bash
# Serves a project's API on port API_PORT (7710 by default, clear of a board
# served on diskette's default 7700) and the web board through Vite with hot
# reload on port 5173. Usage: dev.sh <project folder> <diskette binary>
# Both stop on Ctrl+C.
set -euo pipefail

if [ "$#" -ne 2 ]; then
	echo "usage: dev.sh <project folder> <diskette binary>" >&2
	exit 1
fi

DIR="$1"
BIN="$(realpath "$2")"
API_PORT="${API_PORT:-7710}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Job control gives each background job its own process group, so stopping a
# job also stops the processes npm started.
set -m

SERVER_PID=""
VITE_PID=""
cleanup() {
	trap - INT TERM EXIT
	for pid in "$SERVER_PID" "$VITE_PID"; do
		if [ -n "$pid" ]; then
			kill -- "-$pid" 2>/dev/null || true
			wait "$pid" 2>/dev/null || true
		fi
	done
}
trap 'cleanup; exit 130' INT
trap 'cleanup; exit 143' TERM
trap cleanup EXIT

# The server reads the project from its working directory.
(cd "$DIR" && exec "$BIN" serve --port "$API_PORT") &
SERVER_PID=$!

echo "Open http://localhost:5173"
# Vite runs in the background too, so a signal reaches the traps at once.
DISKETTE_API="http://127.0.0.1:$API_PORT" npm --prefix "$ROOT/web" run dev &
VITE_PID=$!
wait "$VITE_PID"
