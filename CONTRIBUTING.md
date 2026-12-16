# Contributing

Use the Node version in [`.node-version`](.node-version) and pnpm version in
[`package.json`](package.json).

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open the local address printed by `pnpm dev`. Offline, the guide uses fallback
fonts. Keep licensed font files out of git.

## Check your change

Follow the [proof requirements](AGENTS.md#proof) for the files you changed.
For the full check, install Chromium once:

```bash
pnpm exec playwright install chromium
pnpm verify:full
```

On Linux, add `--with-deps` to the install command for [system dependencies](.github/workflows/ci.yml).
For visible changes, check both light and dark modes and attach captures to the
[pull request](.github/pull_request_template.md).
