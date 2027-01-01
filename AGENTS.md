# Agent Guide

put.io's design system. Token sources build the public `@putdotio/design` npm
package and the public guide at `design.put.io`. The web, Apple, Android, Roku,
and TV apps consume the package. Everything here ships publicly.

- [DESIGN.md](DESIGN.md): the web design contract. Open it before changing
  tokens, components or cards.
- [Design guide](system/README.md): open it before editing `system/**`.

## Repo Rules

- `tokens/**/*.tokens.json` is the source of truth. `dist/` and
  `system/tokens.css` are generated.
- A deprecated token stays published until the next major release.
- Publish generic tokens, brand assets and the web contract only. The Tailwind
  theme is the one generated adapter.
- App repositories own platform contracts.
- Tokens name GT America and Berkeley Mono only. Never publish font files.
- Public safety: no private research, local paths, workspace or design file links,
  internal project links, account data, discount strategy or tracker notes.

## Proof

- Token sources: `pnpm tokens:build`, commit `dist/` and `system/tokens.css`,
  then `pnpm verify:full`.
- `system/**`: `pnpm verify:full`, then check the section in `pnpm dev` in
  light and dark. Attach captures with `gh pr create --attach`; never commit
  them.
- Scripts, tests or package config: `pnpm verify:full`.
- `DESIGN.md`: `pnpm verify` checks its frontmatter against the tokens.
- Other Markdown: `pnpm markdown:check`.
- `.github/**`: [CI](.github/workflows/ci.yml) scans workflows on pull requests
  and pushes to `main`.

## Delivery

- After verification on a push to `main`, [CI](.github/workflows/ci.yml) runs
  [Wax](wax.json). It derives the version from release tags and Conventional
  Commits and stamps the package during the build. Keep `0.0.0` in Git.
- On every push to `main` and manual run on `main`, the `deploy` job in
  [CI](.github/workflows/ci.yml) updates `design.put.io` via
  [alchemy.run.ts](alchemy.run.ts) after verification. It skips a commit that is
  no longer the newest on `main`.
