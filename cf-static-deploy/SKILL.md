---
name: cf-static-deploy
description: Set up free static hosting for a frontend project (Vite/React/Vue/Svelte/plain HTML SPA) on Cloudflare Workers static assets via wrangler — writes wrangler.toml, adds an `npm run deploy` script, installs wrangler, builds, and deploys. Use when the user says "deploy this static site", "host for free on Cloudflare", "set up wrangler deploy", "replace surge/netlify with Cloudflare", or invokes /cf-static-deploy. Not for apps that need a backend server or SSR.
---

# Cloudflare static deploy (Workers static assets)

Goal: `npm run deploy` builds the project and publishes `dist/` (or equivalent) to `https://<name>.<subdomain>.workers.dev`.

## 1. Inspect the project
- Read `package.json`: find the build script and the framework.
- Determine the build output dir: Vite → `dist`, CRA → `build`, Astro → `dist`, SvelteKit static → `build`, Next export → `out`. Check the config (`vite.config.*` `build.outDir`, etc.) to confirm.
- Check for an existing `wrangler.toml` / `wrangler.jsonc` — if present, show it and edit rather than overwrite.
- Vite `base`: must be `/` (the default) for workers.dev root hosting. If it's set to a subpath (e.g. for GitHub Pages), flag it to the user.
- If there's no backend/SSR requirement, proceed. If there is, stop and explain that this skill only covers static sites.

## 2. Write config
Use **Workers static assets**, NOT `wrangler pages deploy`. Recent wrangler (v4.1xx+) delegates Pages to Workers and warns/fails on `pages_build_output_dir` configs.

`wrangler.toml` (name = package name, lowercase, `[a-z0-9-]`; compatibility_date = today):
```toml
name = "<project-name>"
compatibility_date = "<YYYY-MM-DD>"

[assets]
directory = "./dist"
not_found_handling = "single-page-application"
```
Use `not_found_handling = "404-page"` instead for multi-page static sites without client-side routing.

## 3. Wire scripts
```bash
npm i -D wrangler
npm pkg set scripts.deploy="npm run build && wrangler deploy"
```
(Use the project's package manager — pnpm/yarn/bun — if a lockfile shows it.)
If npm warns that install scripts were blocked, mention `npm install-scripts ls` / `approve` in case wrangler fails to run.

Add `.wrangler/` to `.gitignore` if missing.

## 4. Verify build
Run the build script and confirm the output dir exists with an `index.html`.

## 5. Auth & deploy
- `npx wrangler whoami` — if not logged in, tell the user to run `! npx wrangler login` (interactive browser OAuth; cannot be done by the agent).
- Deploying publishes publicly — confirm with the user unless they already asked to deploy.
- `npm run deploy`. Report the resulting `*.workers.dev` URL.

## Known errors
| Error | Meaning / fix |
|---|---|
| `code: 10034` "verify your email address to use Workers" / `code: 8000077` "user email must been verified" | Cloudflare account email not verified. The profile page may NOT show an "unverified" badge. Fix: dashboard → Workers & Pages → Create (look for a verify banner with Resend), or Profile → Update email to the same address to trigger a new verification email; else contact support with the code. Then re-run deploy — no re-login needed. |
| "It seems that you have run `wrangler deploy` on a Pages project" / "Missing entry-point" | Config still uses `pages_build_output_dir` or lacks `[assets]`. Switch to the config in step 2. |
| Name already taken | Worker names are per-account; just redeploys. The workers.dev subdomain is per-account, so no global collision. |
| Blank page / 404 on assets after deploy | Wrong `directory`, or build `base` isn't `/`. |

## Report
Summarize files changed (`wrangler.toml`, `package.json` scripts, devDependency, `.gitignore`), build result, and the deployed URL or the exact blocker and the user's next step.
