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

put.io is a content-agnostic cloud file browser.
This file binds the web apps (`www`, `app`, `auth`).
Other platforms take the tokens; their app repos own their rules.

## Colors

- Brand yellow `--yellow-solid` (`#FDCE45`) fills the brand mark, primary actions, file icons and progress.
- Never set brand yellow as text on light surfaces. Use `--yellow-text-secondary`.
- The file browser offers System, Light and Dark. Follow the device setting in System mode.
- Support light surfaces on landing pages, documentation and sign-in.
- Semantic colours mark status only, never decoration.

## Typography

- GT America sets UI, body, headings and display.
- GT America is Latin-only and has no dingbats. Use icons for `✓`, `▶` and `★`.
- Berkeley Mono sets numbers, timestamps, sizes, counts, code, IDs, hashes and filenames.
- Numeric columns use `font-variant-numeric: tabular-nums`.
- The root size stays `100%`. Read text sizes from the `--fs-*` roles.
- Inputs use `--fs-field` (16px) so iOS Safari does not zoom on focus.

## Layout

- Lists, rows and sidebars use whitespace and dividers before cards.
- Spacing sits on the 4px grid (`--space-N` is `N × 4px`). Only 1px and 2px nudges sit off it.
- Borders and soft shadows mark interaction only. Nothing glows. Nothing blurs.
- Default radius is `6px`. Tight controls use `4px`, panels `8–10px`, badges and segmented controls a pill.

## Information hierarchy

- **Files:** Lead with the filename. Keep the file's state and available actions easy to find. Give secondary details such as size and date less visual weight.
- **Transfers:** Make it easy to spot transfers that need intervention among those progressing normally. Keep the reason and any recovery action with the affected transfer.
- **Narrow screens:** Move secondary details below the filename before shrinking text or controls. Check that long names remain distinguishable and actions stay reachable.
- **Website:** Use the first viewport of a landing page to show what the product does, the primary action and a real example. Check that all three still fit on a phone.

## Buttons

- One primary per action group.
- Secondary is filled (`btn-default`) with a `--border` edge. Never a border-only button.
- Ghost is text only: header "Sign in", toolbar actions, "Cancel" beside a filled confirm.
- `:disabled` and `aria-disabled="true"` look the same.
- Submit buttons are never disabled at rest. Filled buttons disable only while pending or finished.
- Hover styles apply only under `(hover: hover) and (pointer: fine)`.
- Focus uses `--shadow-focus`.

## Fields

- Fields are filled with `--field-bg`. Never place a field on `--bg-secondary`.
- `aria-invalid="true"` turns the border and text red and keeps the fill.
- A `.label-action` follows its field in the DOM, so Tab reaches the field first.
- Form feedback uses `.form-callout`. Errors ease in with `.form-reveal`.

## Auth

- The form sits on `--bg`. No card, no panel.
- One left-aligned column, at most 340px wide, above the vertical middle.
- One `--fs-title` title. No subtitle, tagline or marketing copy.
- Tab order: each field and its label action, submit, then secondary links.
- Errors show one red message above submit. Never a boxed `.form-callout`.
- Copy: "Sign in", "Sign up", "That username or password doesn't look right."

### 2FA code

- One `.otp-input`, six `.otp-slot`s.
- Label: "Code from your authenticator app". No hint.
- An edit clears the error. Retry waits for six digits.
- Success shows a disabled `.btn-success` "Verified". The app navigates.
- Show "Use a recovery code" only if the app has that route.

## Content and Icons

- Show raw filenames verbatim. Never parse them into metadata.
- File rows can show Started and Played marks for audio and video.
- Leave out posters, ratings and watch-history badges.
- Icons are Phosphor. File icons are brand yellow. No emoji in product UI.
- Empty states are text-first: a glyph or kaomoji, a plain headline, one actionable sentence.
- Copy is plain, short and dry. Never apologetic.
