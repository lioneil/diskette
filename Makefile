.PHONY: web web-lint build release install uninstall hooks dev

# The project the dev servers serve. A missing project is seeded with demo tickets.
DIR ?= $(CURDIR)/.dev/demo
# The port of the dev API, clear of a board served on diskette's default 7700.
API_PORT ?= 7710
# Where make install puts the binary; set either on the command line.
PREFIX ?= $(HOME)/.local
BINDIR ?= $(PREFIX)/bin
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
	CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -X github.com/lioneil/diskette/internal/cli.Version=$(VERSION)" -o diskette ./cmd/diskette

# Builds the release binary and installs it in BINDIR, under DESTDIR when it is set.
install: release
	@dir="$(DESTDIR)$(BINDIR)"; dir="$${dir%/}"; bin="$(BINDIR)"; bin="$${bin%/}"; \
	install -d "$$dir" && install -m 755 diskette "$$dir/diskette" && echo "Installed $$dir/diskette" && \
	case ":$$PATH:" in *":$$bin:"*|*":$$bin/:"*) ;; *) printf '%s is not on your PATH. Add it in your shell profile:\n  export PATH="%s:$$PATH"\n' "$$bin" "$$bin" ;; esac

# Removes the binary from BINDIR, under DESTDIR when it is set.
uninstall:
	@dir="$(DESTDIR)$(BINDIR)"; dir="$${dir%/}"; \
	if [ -e "$$dir/diskette" ]; then rm -f "$$dir/diskette" && echo "Removed $$dir/diskette"; else echo "No diskette in $$dir"; fi
