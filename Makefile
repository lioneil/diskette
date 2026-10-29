.PHONY: web web-lint build release hooks

web:
	cd web && npm ci && npm run build

web-lint:
	cd web && npm ci && npm run lint && npm run lint:rules

build: web
	go build -o diskette ./cmd/diskette

# Uses the committed hooks in .githooks, such as the pre-push lint.
hooks:
	git config core.hooksPath .githooks

# A release leaves out debug info and local paths. Panics still print function names and line numbers.
release: web
	go build -trimpath -ldflags "-s -w" -o diskette ./cmd/diskette
