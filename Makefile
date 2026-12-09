.PHONY: web web-lint build release hooks dev

# The project the dev servers serve. A missing project is seeded with demo tickets.
DIR ?= $(CURDIR)/.dev/demo
# The port of the dev API, clear of a board served on diskette's default 7700.
API_PORT ?= 7710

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

# A release leaves out debug info and local paths. Panics still print function names and line numbers.
release: web
	go build -trimpath -ldflags "-s -w" -o diskette ./cmd/diskette
