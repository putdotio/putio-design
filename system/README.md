# put.io design system

The guide site and the package's component and Tailwind layers. The design
rules live in [DESIGN.md](../DESIGN.md).

## Preview cards

- `design-system.html` embeds every card.
- Foundation cards are `00-…13-…`. Web cards are `web-<section><n>-<subject>.html`,
  with section `c` components, `p` patterns or `s` screens.
- A card shows specimens only. Rules go in [DESIGN.md](../DESIGN.md).
- Cards load fonts from `static.put.io`:

  ```html
  <link rel="stylesheet" href="https://static.put.io/fonts/gt-america/standard/font.css" />
  <link rel="stylesheet" href="https://static.put.io/fonts/berkeley-mono/variable/font.css" />
  ```

- Toggle `.dark` on `<html>` to switch modes. `?theme=light` or `?theme=dark`
  overrides the guide's choice.
- `<html data-theme-lock="dark">` pins a card to dark. Only the player card
  uses it.

## App artwork

Use `@putdotio/design/assets/` for the [app icon guide](https://design.put.io/preview/01-brand-app-icon.html)
sources. Keep `app-icon-prod-dark.png` (Charcoal) and `app-icon-dev-blueprint.png`
(Blueprint) at full bleed. Apply the launcher mask last.

To rebuild `app-icon-nightly-starfield.png`, run this in the asset directory
with Pillow 13.0.0. The stars-only original remains available.

```python
from PIL import Image

icon = Image.open("app-icon-nightly-stars.png")
moon = Image.open("nightly-fullmoon.png").resize((160, 160))
ship = Image.open("nightly-saucer.png").resize((256, 118))
icon.alpha_composite(moon, (149, 149))
icon.alpha_composite(ship, (538, 774))
icon.save("app-icon-nightly-starfield.png")
```

For wider artwork, tile `nightly-starfield.png` on `#050505` or
`blueprint-grid.png` on `#1979e6`. Position the moon and saucer independently
of the centered `logo-retro-dark.svg`. Use its alpha as a white mask on Blueprint.

## shadcn / Base UI interop

The token layer defines the shadcn names (`--primary`, `--muted-foreground`,
`--input`, `--ring`, …) as aliases of put.io tokens.

- Author against `--field-*` and `--text-secondary`. `--input-*` and
  `--foreground-muted` are deprecated aliases.
- On a solid fill, read `--primary-foreground`, `--destructive-foreground` or
  `--success-foreground`. Never literal `#000` or `#fff`.
- Express state with `data-state` (`open`, `checked`, `completed`, …).
- Mark compound parts with `data-slot` (`modal-header`, `card-title`, …).

### Tailwind v4 theme

`@putdotio/design/tailwind` ([`dist/css/tailwind.css`](../dist/css/tailwind.css))
maps the tokens into Tailwind v4 theme keys: `bg-bg`, `rounded-panel`,
`text-display`, `duration-base`. Import it after `tailwindcss` and
`@putdotio/design/css`, as in the [README](../README.md#use).

- The block is `@theme inline reference`. In custom CSS, read the put.io name
  (`var(--bg)`), never `var(--color-bg)`.
- `text-*` sizes set no line height. `--lh-normal` applies until a `leading-*`
  utility sets one.
- `--spacing` is `var(--space-1)`, so `p-4` is 16px.
- z-indexes, breakpoints and the `tv` group except `--radius-tv` stay out.
