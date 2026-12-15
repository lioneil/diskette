#!/bin/sh
# Installs diskette, the Markdown ticket board, from a GitHub release.
#
#   curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | sh
#
# Downloads the archive for this system and the release's checksums.txt, checks the archive's SHA-256, and
# installs diskette in the install folder, replacing an older copy there. Changes no shell profile and no PATH.
#
# Options, read from the environment:
#   DISKETTE_VERSION      the version to install, such as 0.1.0 (default: the latest release)
#   DISKETTE_INSTALL_DIR  the folder to install in (default: $HOME/.local/bin)
#
# Options, given to sh install.sh:
#   -h, --help            print this text

set -u

# Prints $1 on stderr and exits 1.
die() {
	printf '%s\n' "$1" >&2
	exit 1
}

# Downloads $1 to $2, keeping the tool's own messages in a file. Returns 0 when it worked, 2 when the server answered
# 404, 1 otherwise. The shell opens the output file, since a snap-packaged curl cannot see this system's temp folder.
fetch() {
	if [ "$downloader" = curl ]; then
		curl -fsSL "$1" >"$2" 2>"$tmp/fetch.err"
	else
		wget -O "$2" "$1" 2>"$tmp/fetch.err"
	fi
	status=$?
	[ "$status" -eq 0 ] && return 0
	grep -q -e 'error: 404' -e 'ERROR 404' -e 'HTTP/1\.[01] 404' "$tmp/fetch.err" && return 2
	return 1
}

# Prints the SHA-256 of the file $1.
hash_of() {
	if [ "$hasher" = sha256sum ]; then
		sha256sum "$1" | cut -d ' ' -f 1
	else
		shasum -a 256 "$1" | cut -d ' ' -f 1
	fi
}

main() {
	releases=https://github.com/lioneil/diskette/releases

	for arg in "$@"; do
		case $arg in
		-h | --help)
			if ! [ -f "$0" ] || ! [ -r "$0" ]; then
				die "Download install.sh and run sh install.sh --help to read its options"
			fi
			sed -n '2,/^$/s/^# \{0,1\}//p' "$0"
			exit 0
			;;
		*) die "Unknown option: $arg" ;;
		esac
	done

	uname_s=$(uname -s)
	uname_m=$(uname -m)
	case $uname_s in
	Linux) os=linux ;;
	Darwin) os=darwin ;;
	*) die "Unsupported platform: $uname_s $uname_m" ;;
	esac
	case $uname_m in
	x86_64 | amd64)
		arch=amd64
		# A shell under Rosetta reports x86_64 on Apple silicon.
		if [ "$os" = darwin ] && [ "$(sysctl -in sysctl.proc_translated 2>/dev/null)" = 1 ]; then
			arch=arm64
		fi
		;;
	aarch64 | arm64) arch=arm64 ;;
	*) die "Unsupported platform: $uname_s $uname_m" ;;
	esac

	if command -v curl >/dev/null 2>&1; then
		downloader=curl
	elif command -v wget >/dev/null 2>&1; then
		downloader=wget
	else
		die "curl or wget is required"
	fi
	if command -v sha256sum >/dev/null 2>&1; then
		hasher=sha256sum
	elif command -v shasum >/dev/null 2>&1; then
		hasher=shasum
	else
		die "sha256sum or shasum is required"
	fi

	for tool in tar gzip; do
		command -v "$tool" >/dev/null 2>&1 || die "tar and gzip are required"
	done

	dir=${DISKETTE_INSTALL_DIR:-}
	if [ -z "$dir" ]; then
		[ -n "${HOME:-}" ] || die "HOME is not set: run again with DISKETTE_INSTALL_DIR set to a folder you own"
		dir=$HOME/.local/bin
	fi

	tmp=$(mktemp -d 2>/dev/null) || die "Cannot create a temporary folder"
	trap 'rm -rf "$tmp"; rm -f "$dir/.diskette.new" >/dev/null 2>&1' EXIT
	trap 'exit 1' HUP INT TERM

	requested=${DISKETTE_VERSION:-}
	requested=${requested#v}
	if [ -n "$requested" ]; then
		checksums_url=$releases/download/v$requested/checksums.txt
	else
		checksums_url=$releases/latest/download/checksums.txt
	fi

	fetch "$checksums_url" "$tmp/checksums.txt"
	status=$?
	if [ "$status" -eq 2 ]; then
		if [ -n "$requested" ]; then
			die "Release $requested was not found"
		fi
		die "No release was found"
	elif [ "$status" -ne 0 ]; then
		die "Download failed: $checksums_url"
	fi

	archive=
	expected=
	while read -r line_hash line_name; do
		case $line_name in
		diskette_*_"$os"_"$arch".tar.gz)
			archive=$line_name
			expected=$line_hash
			break
			;;
		esac
	done <"$tmp/checksums.txt"
	if [ -z "$archive" ]; then
		if [ -n "$requested" ]; then
			die "Release $requested has no archive for $os/$arch"
		fi
		die "The latest release has no archive for $os/$arch"
	fi
	version=${archive#diskette_}
	version=${version%_"$os"_"$arch".tar.gz}

	printf 'Downloading diskette %s for %s/%s\n' "$version" "$os" "$arch"
	archive_url=$releases/download/v$version/$archive
	fetch "$archive_url" "$tmp/$archive" || die "Download failed: $archive_url"

	actual=$(hash_of "$tmp/$archive")
	if [ "$actual" != "$expected" ]; then
		die "Checksum mismatch: expected $expected, got $actual"
	fi
	printf 'Checksum OK\n'

	tar -xzf "$tmp/$archive" -C "$tmp" diskette >/dev/null 2>&1 || die "Cannot unpack $archive"

	if ! { mkdir -p "$dir" && cp "$tmp/diskette" "$dir/.diskette.new" && chmod 755 "$dir/.diskette.new" && mv -f "$dir/.diskette.new" "$dir/diskette"; } >/dev/null 2>&1; then
		rm -f "$dir/.diskette.new" >/dev/null 2>&1
		die "Cannot write to $dir: run again with DISKETTE_INSTALL_DIR set to a folder you own"
	fi

	printf 'Installed %s/diskette\n' "$dir"
	"$dir/diskette" --version || die "$dir/diskette did not run"

	case ":$PATH:" in
	*":$dir:"*) ;;
	*) printf 'Add %s to your PATH to run diskette from anywhere.\n' "$dir" ;;
	esac
}

main "$@"
