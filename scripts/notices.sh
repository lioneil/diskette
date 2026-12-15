#!/usr/bin/env bash
# Writes the third-party notices of a release: the license of the Go standard library, of every Go module any release
# target links, of every npm package in the web bundle, and of the EB Garamond font. Usage: notices.sh [output file]
# The output defaults to THIRD-PARTY-NOTICES.txt in the repository root. The npm section builds the web bundle in
# memory, so run `npm ci` in web/ first.
set -euo pipefail

if [ "$#" -gt 1 ]; then
	echo "usage: notices.sh [output file]" >&2
	exit 1
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${1:-$ROOT/THIRD-PARTY-NOTICES.txt}"
case "$OUT" in /*) ;; *) OUT="$PWD/$OUT" ;; esac
mkdir -p "$(dirname "$OUT")"

tmp="$(mktemp -d)"
trap 'chmod -R u+w "$tmp"; rm -rf "$tmp"' EXIT

cd "$ROOT"
GOBIN="$tmp/bin" go install github.com/google/go-licenses/v2@v2.0.1
go mod download

# Each system links its own modules, so every system is saved into its own directory and merged by relative path.
systems="linux darwin windows"
for os in $systems; do
	GOOS="$os" CGO_ENABLED=0 "$tmp/bin/go-licenses" save ./cmd/diskette \
		--ignore github.com/lioneil/diskette --save_path "$tmp/go-$os"
done

rule="$(printf '=%.0s' $(seq 1 78))"
heading() {
	printf '%s\n%s\n%s\n\n' "$rule" "$1" "$rule"
}

{
	heading "Diskette"
	echo "Diskette is licensed GPL-3.0-only; see LICENSE. It includes the software below, each under its own license."
	echo

	heading "Go standard library"
	cat "$(go env GOROOT)/LICENSE"
	echo

	heading "Go modules"
	for os in $systems; do (cd "$tmp/go-$os" && find . -type f | sed 's|^\./||'); done | sort -u |
		while IFS= read -r file; do dirname "$file"; done | sort -u |
		while IFS= read -r module; do
			printf 'module %s\n%s\n' "$module" "$(printf '%0.s-' $(seq 1 60))"
			for os in $systems; do
				if [ -d "$tmp/go-$os/$module" ]; then
					(cd "$tmp/go-$os/$module" && find . -maxdepth 1 -type f | sed 's|^\./||')
				fi
			done | sort -u | while IFS= read -r name; do
				for os in $systems; do
					if [ -f "$tmp/go-$os/$module/$name" ]; then
						cat "$tmp/go-$os/$module/$name"
						break
					fi
				done
				echo
			done
		done

	heading "npm packages"
	(cd web && node scripts/npm-licenses.mjs)
	echo

	heading "EB Garamond"
	cat web/node_modules/@fontsource-variable/eb-garamond/LICENSE
} >"$OUT"
