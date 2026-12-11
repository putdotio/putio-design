<div align="center">
  <p>
    <img src="https://static.put.io/images/putio-boncuk.png" width="72">
  </p>

  <h1>put.io design</h1>

  <p>Public design tokens, brand assets, and design-system guidance for <a href="https://put.io">put.io</a>.</p>

  <p>
    <a href="https://www.npmjs.com/package/@putdotio/design" style="text-decoration:none;"><img src="https://img.shields.io/npm/v/%40putdotio%2Fdesign?style=flat&label=npm&logo=npm&colorA=000000&colorB=000000" alt="npm version"></a>
  </p>
</div>

<br />

## View

Live guide: [design.put.io](https://design.put.io)

## Install

```bash
npm install @putdotio/design
```

## Use

Import the generated tokens first. Web apps also import the component
recipes:

```css
@import "@putdotio/design/css";
@import "@putdotio/design/components";
```

Component recipes consume semantic aliases such as `--field-*`, `--panel-*`,
`--primary`, `--success`, and `--destructive`, not palette tokens.

Tailwind v4 apps add the theme after Tailwind and the tokens. `layer(base)`
keeps the token file's element styles below utilities:

```css
@import "tailwindcss";
@import "@putdotio/design/css" layer(base);
@import "@putdotio/design/tailwind";
```

Utilities then read the tokens: `bg-bg` is `var(--bg)`, `rounded-sm` is
`var(--radius-sm)`, `text-lg` is `var(--fs-lg)`. Theme rules:
[Tailwind v4 theme](system/README.md#tailwind-v4-theme).

Every entrypoint is listed under `exports` in [package.json](package.json).

## Docs

- [Design contract](DESIGN.md)
- [Design guide](system/README.md)
- [Security](https://github.com/putdotio/.github/blob/main/SECURITY.md)
- [Agent guide](AGENTS.md)

## Develop

```bash
pnpm install
pnpm dev
pnpm verify:full
```

`pnpm dev` serves the guide. Offline, cards render in fallback fonts.

## Paper screenshots

Open Paper Desktop. Run `pnpm paper:check --capture FILE_ID BOARD_ID ...` once
for approved boards. Run `pnpm paper:check` after edits. Keep the JPEGs in
`paper/out/baselines/` private. Move a baseline out before replacing it.

## License

[MIT](LICENSE)
