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
#   --uninstall           remove the desktop launcher and the login entry (the desktop file, icons and autostart file on Linux, Diskette.app and the LaunchAgent on macOS) and leave the binary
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

# Prints the folder the desktop launcher's files go in on Linux.
data_home() {
	if [ -n "${XDG_DATA_HOME:-}" ]; then
		printf '%s\n' "$XDG_DATA_HOME"
	elif [ -n "${HOME:-}" ]; then
		printf '%s\n' "$HOME/.local/share"
	else
		return 1
	fi
}

# Prints the folder the login entry's autostart folder is in on Linux.
config_home() {
	if [ -n "${XDG_CONFIG_HOME:-}" ]; then
		printf '%s\n' "$XDG_CONFIG_HOME"
	elif [ -n "${HOME:-}" ]; then
		printf '%s\n' "$HOME/.config"
	else
		return 1
	fi
}

# Writes the desktop file and the icons that the app search of a Linux desktop reads, for the binary in $dir.
launcher_linux() {
	data=$(data_home) || return 1
	desktop=$data/applications/diskette.desktop
	mkdir -p "$data/applications" || return 1
	# The Desktop Entry specification quotes an Exec path that has spaces.
	printf '%s\n' '[Desktop Entry]' 'Type=Application' 'Name=Diskette' 'Comment=Show the running boards in the system tray' "Exec=\"$dir/diskette\" tray" 'Icon=diskette' 'Terminal=false' 'Categories=Development;' >"$desktop" || return 1
	for size in 48 128 256; do
		mkdir -p "$data/icons/hicolor/${size}x${size}/apps" || return 1
		cp "$tmp/icons/diskette-$size.png" "$data/icons/hicolor/${size}x${size}/apps/diskette.png" || return 1
	done
	mkdir -p "$data/icons/hicolor/scalable/apps" || return 1
	cp "$tmp/icons/diskette.svg" "$data/icons/hicolor/scalable/apps/diskette.svg" || return 1
	# The caches only speed up the first search, so a missing tool or a failure is ignored.
	if command -v update-desktop-database >/dev/null 2>&1; then
		update-desktop-database "$data/applications" >/dev/null 2>&1
	fi
	if command -v gtk-update-icon-cache >/dev/null 2>&1; then
		gtk-update-icon-cache -q -t "$data/icons/hicolor" >/dev/null 2>&1
	fi
	printf 'Installed %s\n' "$desktop"
	return 0
}

# Writes ~/Applications/Diskette.app, which Spotlight finds and which starts the tray from the binary in $dir.
launcher_darwin() {
	[ -n "${HOME:-}" ] || return 1
	bundle=$HOME/Applications/Diskette.app
	# A bundle from an earlier install goes first, so a copy never nests inside it.
	rm -rf "$bundle"
	mkdir -p "$bundle/Contents/MacOS" "$bundle/Contents/Resources" || return 1
	cat >"$bundle/Contents/Info.plist" <<EOF || return 1
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CFBundleName</key>
	<string>Diskette</string>
	<key>CFBundleDisplayName</key>
	<string>Diskette</string>
	<key>CFBundleIdentifier</key>
	<string>io.github.lioneil.diskette</string>
	<key>CFBundleExecutable</key>
	<string>diskette-tray</string>
	<key>CFBundleIconFile</key>
	<string>diskette</string>
	<key>CFBundlePackageType</key>
	<string>APPL</string>
	<key>CFBundleShortVersionString</key>
	<string>$version</string>
	<key>LSUIElement</key>
	<true/>
	<key>NSHighResolutionCapable</key>
	<true/>
</dict>
</plist>
EOF
	printf '#!/bin/sh\nexec "%s/diskette" tray\n' "$dir" >"$bundle/Contents/MacOS/diskette-tray" || return 1
	chmod 755 "$bundle/Contents/MacOS/diskette-tray" || return 1
	iconset=$tmp/diskette.iconset
	mkdir -p "$iconset" || return 1
	sips -z 16 16 "$tmp/icons/diskette-256.png" --out "$iconset/icon_16x16.png" >/dev/null 2>&1 || return 1
	sips -z 32 32 "$tmp/icons/diskette-256.png" --out "$iconset/icon_32x32.png" >/dev/null 2>&1 || return 1
	cp "$tmp/icons/diskette-128.png" "$iconset/icon_128x128.png" || return 1
	cp "$tmp/icons/diskette-256.png" "$iconset/icon_256x256.png" || return 1
	iconutil -c icns "$iconset" -o "$bundle/Contents/Resources/diskette.icns" || return 1
	printf 'Installed %s\n' "$bundle"
	return 0
}

# Removes the launcher this system gets and the login entry that starts the tray, and prints each path it removed. The binary stays.
uninstall_launchers() {
	removed=0
	if [ "$1" = linux ]; then
		data=$(data_home) || data=
		if [ -n "$data" ]; then
			for path in "$data/applications/diskette.desktop" \
				"$data/icons/hicolor/48x48/apps/diskette.png" \
				"$data/icons/hicolor/128x128/apps/diskette.png" \
				"$data/icons/hicolor/256x256/apps/diskette.png" \
				"$data/icons/hicolor/scalable/apps/diskette.svg"; do
				if [ -e "$path" ]; then
					rm -f "$path" && printf 'Removed %s\n' "$path" && removed=1
				fi
			done
			# The caches only speed up the app search, so a missing tool or a failure is ignored.
			if [ -d "$data/applications" ] && command -v update-desktop-database >/dev/null 2>&1; then
				update-desktop-database "$data/applications" >/dev/null 2>&1
			fi
			if [ -d "$data/icons/hicolor" ] && command -v gtk-update-icon-cache >/dev/null 2>&1; then
				gtk-update-icon-cache -q -t "$data/icons/hicolor" >/dev/null 2>&1
			fi
		fi
		config=$(config_home) || config=
		if [ -n "$config" ] && [ -e "$config/autostart/diskette.desktop" ]; then
			rm -f "$config/autostart/diskette.desktop" && printf 'Removed %s\n' "$config/autostart/diskette.desktop" && removed=1
		fi
	elif [ -n "${HOME:-}" ]; then
		if [ -e "$HOME/Applications/Diskette.app" ]; then
			rm -rf "$HOME/Applications/Diskette.app" && printf 'Removed %s\n' "$HOME/Applications/Diskette.app" && removed=1
		fi
		if [ -e "$HOME/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist" ]; then
			rm -f "$HOME/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist" && printf 'Removed %s\n' "$HOME/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist" && removed=1
		fi
	fi
	[ "$removed" -eq 1 ] || printf 'No launcher is installed\n'
}

main() {
	releases=https://github.com/lioneil/diskette/releases
	uninstall=0

	for arg in "$@"; do
		case $arg in
		--uninstall) uninstall=1 ;;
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
	if [ "$uninstall" -eq 1 ]; then
		uninstall_launchers "$os"
		exit 0
	fi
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
	# An archive from before the tray has no icons folder, so a missing member is not an error: it gets no launcher.
	tar -xzf "$tmp/$archive" -C "$tmp" icons >/dev/null 2>&1

	if ! { mkdir -p "$dir" && cp "$tmp/diskette" "$dir/.diskette.new" && chmod 755 "$dir/.diskette.new" && mv -f "$dir/.diskette.new" "$dir/diskette"; } >/dev/null 2>&1; then
		rm -f "$dir/.diskette.new" >/dev/null 2>&1
		die "Cannot write to $dir: run again with DISKETTE_INSTALL_DIR set to a folder you own"
	fi

	# The launchers name the binary by this path, and a relative one would break once they run from another folder.
	dir=$(cd "$dir" && pwd)

	printf 'Installed %s/diskette\n' "$dir"
	"$dir/diskette" --version || die "$dir/diskette did not run"

	if [ -d "$tmp/icons" ]; then
		case $os in
		linux) launcher_linux || printf 'Could not write the desktop launcher\n' >&2 ;;
		darwin) launcher_darwin || printf 'Could not write the Diskette app\n' >&2 ;;
		esac
	fi

	case ":$PATH:" in
	*":$dir:"*) ;;
	*) printf 'Add %s to your PATH to run diskette from anywhere.\n' "$dir" ;;
	esac
}

main "$@"
