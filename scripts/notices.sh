#!/usr/bin/env bash
# Writes the third-party notices of a release: the license of the Go standard library, of every Go module any release
# target links, of every npm package in the web bundle, of the EB Garamond font and of the Lucide icons. Usage: notices.sh [output file]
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

# go-licenses stops the script for a linked module with no license or an unknown one. Its save is not read: a reciprocal
# license makes it copy the module's source, so the texts come from the module folders below.
# The macOS tray backend has no Go files without cgo, so the darwin pass sets it; neither tool compiles anything.
for os in linux darwin windows; do
	cgo=0
	[ "$os" = darwin ] && cgo=1
	GOOS="$os" CGO_ENABLED="$cgo" "$tmp/bin/go-licenses" save ./cmd/diskette \
		--ignore github.com/lioneil/diskette --save_path "$tmp/go-$os"
done

# Each system links its own modules, so the modules of all three are listed, once each, with their folders in the module cache.
for os in linux darwin windows; do
	cgo=0
	[ "$os" = darwin ] && cgo=1
	GOOS="$os" CGO_ENABLED="$cgo" go list -deps -f '{{with .Module}}{{if not .Main}}{{.Path}} {{.Version}} {{.Dir}}{{end}}{{end}}' ./cmd/diskette
done | sort -u >"$tmp/modules.txt"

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
	# Every license-like file at the root of a module: LICENSE, LICENCE, COPYING and NOTICE, with any suffix, such as the
	# LICENSE-3RD-PARTY.md of modernc.org/libc that holds the musl and Go texts.
	while read -r path version dir; do
		printf 'module %s %s\n%s\n' "$path" "$version" "$(printf '%0.s-' $(seq 1 60))"
		found=0
		while IFS= read -r file; do
			found=1
			cat "$file"
			echo
		done < <(find "$dir" -maxdepth 1 -type f \( -iname 'licen[cs]e*' -o -iname 'copying*' -o -iname 'notice*' \) | sort)
		if [ "$found" = 0 ]; then
			echo "no license file in $dir" >&2
			exit 1
		fi
	done <"$tmp/modules.txt"

	heading "npm packages"
	(cd web && node scripts/npm-licenses.mjs)
	echo

	heading "EB Garamond"
	cat web/node_modules/@fontsource-variable/eb-garamond/LICENSE
	echo

	heading "Lucide icons"
	cat web/src/components/icons/LICENSE
} >"$OUT"
