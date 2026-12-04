---
version: "0.1.0"
name: "put.io Design System"
description: "Public token and guidance contract for put.io product surfaces."
colors:
  brand: "hsl(44.7, 97.9%, 63.1%)"
  dark:
    app-bg: "hsl(0, 0%, 8.5%)"
    page-bg: "hsl(0, 0%, 0%)"
    text: "hsl(0, 0%, 93.0%)"
    text-muted: "hsl(0, 0%, 62.8%)"
    border: "hsl(0, 0%, 24.3%)"
    success: "hsl(151, 55%, 41.5%)"
    danger: "hsl(358, 75%, 59%)"
  light:
    app-bg: "hsl(0, 0%, 100%)"
    page-bg: "hsl(0, 0%, 97.3%)"
    text: "hsl(0, 0%, 9.0%)"
    text-muted: "hsl(0, 0%, 43.5%)"
    border: "hsl(0, 0%, 85.8%)"
    success: "hsl(151, 55%, 41.5%)"
    danger: "hsl(358, 75%, 59%)"
typography:
  ui:
    family: '"GT America", sans-serif'
    weight: 400
    size: "0.875rem"
    lineHeight: 1.45
  display:
    family: '"GT America", sans-serif'
    weight: 900
    size: "6rem"
    lineHeight: 1.1
  mono:
    family: '"Berkeley Mono", monospace'
    weight: 400
    size: "0.875rem"
    lineHeight: 1.45
rounded:
  sm: "4px"
  default: "6px"
  md: "8px"
  lg: "10px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "32px"
  xl: "64px"
components:
  button:
    primary-bg: "{colors.brand}"
    radius: "{rounded.default}"
  input:
    radius: "{rounded.default}"
  file-row:
    icon: "{colors.brand}"
---

# put.io Design System

## Overview

put.io is a content-agnostic cloud file browser: fast, quiet, and honest about raw filenames, folders, transfers, storage, playback, and settings (media metadata is usually absent).

## Binding Tiers

Web mocks are never native specs. Every preview card declares its tier (`system/preview/_tier.css`):

- **Tier 0 (Foundations):** `tokens/` values only; binds every tier.
- **Tier 1 (`www` · `app` · `auth`):** Tokens + `system/components.css` recipes (contract here only).
- **Tier 2 (`iOS` · `iPadOS` · `tvOS` · `watchOS` · `Android` · `Android TV`):** Tokens only; stock platform components/guidelines (shipped tvOS/Android TV custom Phosphor components are documented drift).
- **Tier 3 (`Roku`):** Tier 2 + custom SceneGraph conventions.
- **Tier 4 (`tv.put.io` · `Tizen` · `webOS`):** Web system restrained to a calm, list-first 10-foot UI.

Tier 1/3/4 own component recipes (`Components`); Tier 2 uses platform controls (`Elements`). Per-platform contracts live in `platforms/<platform>/DESIGN.md` or the app repo it links. File-type icons are brand-yellow Phosphor icons on every tier.

## Colors

- Brand yellow `#FDCE45` (`--yellow-solid`, hover `--yellow-solid-hover`) is flat in both modes for brand mark, primary actions, file/folder emphasis, and progress. Never use brand yellow as text on light surfaces — use `--yellow-text-secondary`.
- Dark is the default product mode; light serves landing pages, docs, and light-better states. Red, green, and neutral come from `tokens/`.

## Typography

- **GT America** sets UI, display, and native filenames (medium labels/controls, bold hierarchy, black display). **Latin-only** (523 codepoints, Western/Central European + Turkish; **no dingbats** like `✓` `▶` `★` — use icons). Keep a fallback family wherever filenames render (one-font-per-label platforms must ship a fallback or render `.notdef`).
- **Berkeley Mono** sets numerics, timestamps, sizes, ETAs, counts, code, logs, IDs, hashes, magnet URIs, and web filenames; add `font-variant-numeric: tabular-nums` on numeric columns.
- **TV:** Native TV (Android TV and tvOS) uses Berkeley Mono for sign-in codes, sizes, versions, and numerics. Web TV and Roku use GT America (Web TV uses `tnum` without a mono face; Roku lacks OpenType `tnum` too, getting proportional figures with `1` = 399/1000 em and `0` = 636 — budget timecodes for reflow).
- Root stays browser default `100%` (16px). Choose semantic text roles from `tokens/` (`--fs-ui` 14px chrome, `--fs-body` 16px body, `--fs-caption` 12px captions, `--fs-field` 16px inputs to prevent iOS Safari focus zoom, `--fs-title` 22px titles, mono `--fs-title` for OTP digits).

## Layout & Spacing

- File-browser layouts (lists, rows, columns, sidebars, toolbars, sheets): whitespace and dividers before cards.
- Web spacing uses Tailwind's 4px grid (`--space-N` = `N × 4px`; 1–2px hairline nudges only). TV/Roku keep their 3px FHD grid; native platforms keep platform metrics. See `tokens/` for `--space-*`, `--z-*`, and `--bp-*` (`@media` takes literal pixels).

## Elevation & Depth

Borders and soft shadows mark interaction: popovers, modals, menus, TV focus, drag-and-drop targets. Nothing glows; TV focus is a solid fill.

## Shapes

Default radius `6px` (`4px` tight controls, `8–10px` panels, pill for segmented controls and badges). TV uses `--radius-tv` (`12px`) plus pills and circles.

## Components

`system/components.css` binds web in full; TV shares list-first look within platform conventions.

### Buttons

- **Variants:** Primary (`--button-primary-*`, max one per action group), Secondary (filled `--button-default-bg` + `--border` — never border-only, which vanishes on dark), Ghost (text-only for header `Sign in`, toolbar, `Cancel`, icon-only).
- **Disabled:** `:disabled` and `aria-disabled="true"` read identically. Submit buttons are **never disabled at rest** (submit validates); filled buttons disable only while pending (with spinner) or finished (`.btn-success` `data-state="success"`, e.g. 2FA "Verified"), keeping fill/label at full opacity. Secondary/ghost drop text to `--solid` at full opacity.
- **Hover & focus:** Hover only inside `(hover: hover) and (pointer: fine)`. Focus uses `--shadow-focus` (≥3:1 contrast in both modes). Four sizes (`36/32/28/24px`) via `--button-*`; dark bar on light page uses `.dark`; sticky nav CTA is `md`. TV buttons use `tv` scale + `--radius-tv`.

### Rows, fields, and panels

- File rows: raw names, compact metadata, obvious hover/focus at constant row height.
- `.label-action` sits at end of label row visually, placed **after** the field in DOM so Tab hits the field first.
- Fields are filled (`--field-bg` = `--bg-secondary`, never placed on `--bg-secondary` surface), `--field-border`, `--field-ring` (≥3:1 WCAG 1.4.11). `aria-invalid="true"` turns border/text red while keeping fill.
- General feedback uses `.form-callout` (`info`/`success`/`error`; `.inline` drops box). Errors ease in via `.form-reveal` (`--dur-reveal`, disabled under `prefers-reduced-motion`); keep `role="alert"` mounted and clear text after collapse.

### Auth

- **No card or panel:** form sits directly on `--bg` (`system/components.css` `.auth-*`). Top-left logo (`30.33px` box), empty top-right, single left-aligned column (`≤340px`), horizontally centered and **optically centered vertically (~45% viewport height, never below midpoint)**; quiet centered footer (`Terms · Privacy · Help`, `--fs-caption`).
- One `--fs-title` (`22px`, medium weight, `--tracking-snug`) title, no subtitles/taglines/marketing. Standard 36px filled fields + full-width primary button. Labels small, muted, above field.
- Secondary links sit in `.auth-links` below form (two items split to edges; single item centers; bare muted links vs `--text` medium prompt links). Back link uses inline Phosphor arrow-left SVG.
- **Tab order:** fields (each followed by its `.label-action`), submit, then secondary links — DOM matches visual order, no positive `tabindex`. Password reveal toggle takes `tabindex="-1"` with accessible name.
- **Errors:** single red `--fs-ui` message in `.form-reveal` above submit; **never** use boxed `.form-callout` in auth. Copy: `"Sign in"`, `"Sign up"`, `"That username or password doesn't look right."`
- **2FA OTP:** single `.otp-input` (`inputmode="numeric"`, `autocomplete="one-time-code"`, `maxlength="6"`) driving two `.otp-group`s / six `.otp-slot`s (mono digits, label `"Code from your authenticator app"`, no hint). Editing an invalid code clears error; retry waits for 6 digits. `data-state="verifying"` disables input, keeps digits, polite live region; `data-state="success"` keeps read-only digits, `role="status"` continuation, disabled `.btn-success` `"Verified"` (consumer owns navigation). Show `"Use a recovery code"` only when consumer owns the route.

### TV

- List-first, focus-first file browser (never a poster wall). Solid token surfaces — **no blur or translucency**.
- Focus is a solid fill (`--component-bg-active` rows; 1px `--border-width` web TV buttons — `tv.focus.borderWidth` 3px is unused). Home hub pushes full screens (no tab bar); menus are centered modals.
- `tv` token group is adapter data absent from web CSS — cite by graph path (`tv.overscan.x`, `tv.focus.row.*`), **never** `--tv-*`. **`tv.z.overlay` sits above `tv.z.toast`** (reverse of web).

## Content and Icons

Show raw filenames verbatim (`The.Wire.S03E04.Back.Burners.1080p.BluRay.x264-DEMAND.mkv`). Icons are Phosphor inline SVG; **no emoji** in product UI.
