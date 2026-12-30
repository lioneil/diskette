---
title: Solid tray icon for the macOS menu bar
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [cli]
points: 2
sprint: SPRINT-0013
created: 2026-12-30T09:06:24+08:00
updated: 2026-12-30T09:46:19+08:00
resolved: 2026-12-30T09:46:19+08:00
---

### Goal

**As a macOS user with Diskette in the menu bar**, _I want its icon to be a solid shape_, **so that** _it is as easy to see as the icons beside it_.

### Need / Pain / Gain

The menu bar icon, `assets/tray/trayTemplate@2x.png`, is the hand-drawn mark's thin outline with a solid label. Beside the solid icons of the battery, Wi-Fi and other apps it looks thin and pale. The user asked on 2026-12-30 to swap its fills, and to see another drawing beside that one.

### Business Value

The tray is how a macOS user opens, starts and stops boards, so its icon has to be found at a glance.

### Acceptance Criteria

1. [x] **When** the tray runs on macOS, **then** the menu bar shows the drawing picked in the mockup, with a solid disk body and its details cut out.
2. [x] **Then** the icon is readable on a light and a dark menu bar, on a Retina and a standard screen.
3. [x] **Then** every pixel of `trayTemplate.png` and `trayTemplate@2x.png` is black and only its alpha varies, so macOS still tints it.
4. [x] **Then** the Linux and Windows tray icons and the favicon are unchanged.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

Unchanged

#### Accessibility

The solid body gives the icon more contrast against the menu bar. macOS still tints it for a light or dark bar.

#### Components and styling

No component or class changes. The masters `assets/tray/source/template-16.svg` and `template-32.svg` are redrawn, and `assets/tray/source/render.html` renders the two PNGs. The user picks the drawing in the mockup before it is built.

#### Responsive layout

N/A

#### Read-only board

N/A

#### Empty, loading and error states

N/A

#### Live updates

N/A: a running tray shows the old icon until it restarts.

#### CLI, MCP and API parity

N/A: the icon is part of `diskette tray` only.

#### Bulk operations

N/A

#### Documentation

`docs/wiki/brand.md` describes the new macOS templates and their masters.

### Out of Scope

- The Linux and Windows tray icons, the favicon and the app icon.

### Additional information

- Source: the user's request and menu bar screenshot in the session of 2026-12-30.
- Design: `progress/mockup/index.html` in this ticket's folder.
- Related: DEV-0204 (the first tray icons), DEV-0259 (the outline template).
- Decision: the user picked (f) in the mockup on 2026-12-30: today's hand-drawn body filled, the shutter lines cut through the top edge, and a thin bottom edge under the label.
- Open questions: none.
