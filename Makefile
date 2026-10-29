.PHONY: web web-lint build release

web:
	cd web && npm ci && npm run build

web-lint:
	cd web && npm ci && npm run lint && npm run lint:rules

build: web
	go build -o diskette ./cmd/diskette

# A release leaves out debug info and local paths. Panics still print function names and line numbers.
release: web
	go build -trimpath -ldflags "-s -w" -o diskette ./cmd/diskette
