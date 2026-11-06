---
title: Explore HTTPS for diskette serve
type: task
priority: Low
created: 2026-10-29T01:14:28+08:00
updated: 2026-10-29T01:14:40+08:00
links: {relates: [DEV-0003]}
rank: 47104
---

Find out whether and how `diskette serve` should offer HTTPS. Over plain HTTP the web board, the JSON API and the MCP endpoint's bearer token travel unencrypted, which is harmless on loopback but exposes the token and every ticket once `--host` opens the board to a LAN. Options to weigh: a self-signed certificate generated and stored per user, `--cert`/`--key` flags for a certificate the user brings, a locally trusted CA in the style of mkcert, or documenting a reverse proxy such as Caddy; and for each, what MCP clients (Claude Code first) and browsers accept, and what it costs in binary size and setup steps.

**Done when:** a wiki page under `docs/wiki/` compares the options and recommends one, or recommends staying on HTTP, and a follow-up ticket exists for the recommended option if it is worth building.
