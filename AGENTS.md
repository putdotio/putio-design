# Agent Guide

put.io's design system. Token sources build the public `@putdotio/design` npm
package, the public guide at `design.put.io`, and the claude.ai design system.
The web, Apple, Android, Roku, and TV apps consume the package. Everything
here ships publicly.

- [DESIGN.md](DESIGN.md): the design contract; open before changing tokens,
  components, or cards.
- [Design guide](system/README.md): open before editing `system/**`.

## Repo Rules

- `tokens/**/*.tokens.json` is the source of truth; `dist/` and
  `system/tokens.css` are generated.
- A deprecated token stays published until the next major release removes it.
- Publish generic token artifacts, brand assets, and the design contract only.
  The Tailwind theme is the one generated adapter; platform repos own theirs.
  Add another only when a consuming platform repo asks for it.
- Tokens name GT America and Berkeley Mono only. Never publish proprietary
  font files unless their licensing is cleared.
- Platform design canvases live outside this repo; per-platform contracts move
  to their app repositories.
- Content and icons: follow [DESIGN.md](DESIGN.md#content-and-icons) (raw
  filenames, no invented metadata).
- Public safety: no private research, local paths, auth-gated or workspace
  URLs, internal project links, private-workspace screenshots, team photos,
  account data, discount strategy, tracker notes, or claude.ai artifact URLs.

## Proof

- Token sources: `pnpm tokens:build`, commit `dist/` and `system/tokens.css`,
  then `pnpm verify:full`.
- Guide (`system/**`): `pnpm verify:full`, then check the affected section
  from `pnpm dev` in light and dark. Attach the captures to the pull request
  with `gh pr create --attach` (gh 2.99+); keep them out of Git.
- Scripts, infra, or package config: `pnpm verify:full`.
- Artifact inputs (`artifact/**`, `scripts/build-artifact.ts`): `pnpm verify`
  builds it; after publishing, check the changed cards on the artifact page.
- Paper token payload and sync (`scripts/*paper-tokens.ts`): `pnpm verify`
  builds `paper/out/tokens.json` and runs the sync's tests. Keep Paper file
  IDs and workspace links out of the repo.
- `DESIGN.md`: `pnpm verify`, which checks its frontmatter against the tokens.
- Other Markdown: `pnpm markdown:check`.
- Workflows (`.github/**`): CI lints them only after they reach `main`, not
  on pull requests.

## Delivery

Merges to `main` drive npm publishing ([CI](.github/workflows/ci.yml)) and
`design.put.io` deploys ([Deploy](.github/workflows/deploy.yml), `production`
stage only in [alchemy.run.ts](alchemy.run.ts)).

### claude.ai design system

- Nothing republishes the `put.io design` artifact automatically. After a
  merge that changes `tokens/`, `system/{components,tv}.css`,
  `system/assets/**`, `system/preview/{0,1}*.html`, `system/preview/_*`,
  `artifact/**`, or `scripts/build-artifact.ts`, run the
  [republish-design-artifact](.claude/skills/republish-design-artifact/SKILL.md)
  skill.
- Never edit the artifact on its page; the next publish overwrites the edit.

### Paper

- After a merge that changes `tokens/`, run `pnpm paper:sync --apply` on a Mac
  with Paper Desktop open and signed in to the put.io team. It syncs every
  file in the Paper folder `put.io`; drop `--apply` for a dry run, and pass
  `--file <name>` to limit it.
- It never deletes a token a node still uses: it reports it as blocked and
  exits 1. Remove the uses in Paper, then run it again.
