.PHONY: web build release

web:
	cd web && npm ci && npm run build

build: web
	go build -o diskette ./cmd/diskette

# A release leaves out debug info and local paths. Panics still print function names and line numbers.
release: web
	go build -trimpath -ldflags "-s -w" -o diskette ./cmd/diskette
