.PHONY: web web-lint build release install uninstall hooks dev

# The project the dev servers serve. A missing project is seeded with demo tickets.
DIR ?= $(CURDIR)/.dev/demo
# The port of the dev API, clear of a board served on diskette's default 7700.
API_PORT ?= 7710
# Where make install puts the binary (BINDIR) and, on Linux, the desktop entry and icons (DATADIR); set any on the command line.
PREFIX ?= $(HOME)/.local
BINDIR ?= $(PREFIX)/bin
DATADIR ?= $(PREFIX)/share
# The macOS tray needs cgo, and a build without it has no tray code, so a release on a Mac builds with cgo.
CGO ?= $(if $(filter Darwin,$(shell uname -s)),1,0)
# The version make release stamps for --version. A tag build gets the tag's version from GoReleaser.
VERSION ?= dev

web:
	cd web && npm ci && npm run build

web-lint:
	cd web && npm ci && npm run lint && npm run lint:rules

build: web
	go build -o diskette ./cmd/diskette

# Serves a project's API on port 7710 (API_PORT=) and the web board with hot reload on port 5173.
# Vite serves the UI, so the binary is built without the web build.
dev:
	@test -d web/node_modules || npm ci --prefix web
	go build -o .dev/diskette ./cmd/diskette
	@test -d "$(DIR)/.diskette" || scripts/dev-seed.sh "$(DIR)" .dev/diskette
	@API_PORT=$(API_PORT) scripts/dev.sh "$(DIR)" .dev/diskette

# Uses the committed hooks in .githooks, such as the pre-push lint.
hooks:
	git config core.hooksPath .githooks

# A release leaves out debug info and local paths, and stamps VERSION. Panics still print function names and line numbers.
release: web
	CGO_ENABLED=$(CGO) go build -trimpath -ldflags "-s -w -X github.com/lioneil/diskette/internal/cli.Version=$(VERSION)" -o diskette ./cmd/diskette

# Builds the release binary and installs it in BINDIR, under DESTDIR when it is set.
install: release
	@dir="$(DESTDIR)$(BINDIR)"; dir="$${dir%/}"; bin="$(BINDIR)"; bin="$${bin%/}"; \
	install -d "$$dir" && install -m 755 diskette "$$dir/diskette" && echo "Installed $$dir/diskette" && \
	case ":$$PATH:" in *":$$bin:"*|*":$$bin/:"*) ;; *) printf '%s is not on your PATH. Add it in your shell profile:\n  export PATH="%s:$$PATH"\n' "$$bin" "$$bin" ;; esac
	@if [ "$$(uname -s)" = Linux ]; then \
		data="$(DESTDIR)$(DATADIR)"; data="$${data%/}"; bin="$(BINDIR)"; bin="$${bin%/}"; \
		install -d "$$data/applications" && \
		printf '%s\n' '[Desktop Entry]' 'Type=Application' 'Name=Diskette' 'Comment=Show the running boards in the system tray' "Exec=\"$$bin/diskette\" tray" 'Icon=diskette' 'Terminal=false' 'Categories=Development;' > "$$data/applications/diskette.desktop" && \
		install -D -m 644 assets/app/diskette-48.png "$$data/icons/hicolor/48x48/apps/diskette.png" && \
		install -D -m 644 assets/app/diskette-128.png "$$data/icons/hicolor/128x128/apps/diskette.png" && \
		install -D -m 644 assets/app/diskette-256.png "$$data/icons/hicolor/256x256/apps/diskette.png" && \
		install -D -m 644 assets/app/diskette.svg "$$data/icons/hicolor/scalable/apps/diskette.svg" && \
		{ ! command -v update-desktop-database >/dev/null 2>&1 || update-desktop-database "$$data/applications" >/dev/null 2>&1 || true; } && \
		{ ! command -v gtk-update-icon-cache >/dev/null 2>&1 || gtk-update-icon-cache -q -t "$$data/icons/hicolor" >/dev/null 2>&1 || true; } && \
		echo "Installed $$data/applications/diskette.desktop"; \
	fi

# Removes the binary from BINDIR and, on Linux, the desktop entry and icons from DATADIR, under DESTDIR when it is set.
# With no DESTDIR it also removes the login entry that starts the tray: the autostart file on Linux and the LaunchAgent on macOS.
uninstall:
	@dir="$(DESTDIR)$(BINDIR)"; dir="$${dir%/}"; \
	if [ -e "$$dir/diskette" ]; then rm -f "$$dir/diskette" && echo "Removed $$dir/diskette"; else echo "No diskette in $$dir"; fi
	@data="$(DESTDIR)$(DATADIR)"; data="$${data%/}"; \
	if [ -e "$$data/applications/diskette.desktop" ]; then rm -f "$$data/applications/diskette.desktop" && echo "Removed $$data/applications/diskette.desktop"; fi; \
	rm -f "$$data/icons/hicolor/48x48/apps/diskette.png" "$$data/icons/hicolor/128x128/apps/diskette.png" "$$data/icons/hicolor/256x256/apps/diskette.png" "$$data/icons/hicolor/scalable/apps/diskette.svg"; \
	if [ -d "$$data/applications" ] && command -v update-desktop-database >/dev/null 2>&1; then update-desktop-database "$$data/applications" >/dev/null 2>&1 || true; fi; \
	if [ -d "$$data/icons/hicolor" ] && command -v gtk-update-icon-cache >/dev/null 2>&1; then gtk-update-icon-cache -q -t "$$data/icons/hicolor" >/dev/null 2>&1 || true; fi
	@if [ -z "$(DESTDIR)" ]; then autostart="$${XDG_CONFIG_HOME:-$$HOME/.config}/autostart/diskette.desktop"; \
	if [ -e "$$autostart" ]; then rm -f "$$autostart" && echo "Removed $$autostart"; fi; \
	agent="$$HOME/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist"; \
	if [ -e "$$agent" ]; then rm -f "$$agent" && echo "Removed $$agent"; fi; fi
