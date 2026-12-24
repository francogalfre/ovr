# Deploy

One Cloudflare Worker named `ovr` serves the built PWA from `applications/web/dist` and answers `/api/*`, at `https://ovr.<your-subdomain>.workers.dev`. Every merge to `main` deploys it. Nobody deploys from their own computer, agents included.

The facts about Cloudflare and GitHub below were read on 2026-12-22.

## One-time setup

The maintainer does these steps once, before the first deploy.

1. Create a free Cloudflare account at <https://dash.cloudflare.com/sign-up>.
2. Register the account's `workers.dev` subdomain: open **Workers & Pages** and set the subdomain ([workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)). Without it the first deploy stops before uploading anything, see [First deploy](#first-deploy).
3. Copy the account ID ([where to find it](https://developers.cloudflare.com/fundamentals/account/find-account-and-zone-ids/)).
4. Create the API token, see [Token permissions](#token-permissions).
5. Create the GitHub environment `production`: repository **Settings** > **Environments**, with **Deployment branches and tags** set to selected branches and only `main`. Without that limit, anyone who can push a branch could use the secrets. This is available on public repositories ([deployment environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)).
6. Add two secrets to that environment, not to the repository:

```sh
gh secret set CLOUDFLARE_API_TOKEN --env production
gh secret set CLOUDFLARE_ACCOUNT_ID --env production
```

Both commands ask for the value, so it stays out of the shell history. Delete repository secrets with the same names if they exist.

## Token permissions

The production token was made from the **Edit Cloudflare Workers** template, which grants more than this. Narrow it when it is rotated.

The smallest one is an account API token (**Manage account** > **Account API tokens**, [account owned tokens](https://developers.cloudflare.com/fundamentals/api/get-started/account-owned-tokens/)), limited to this one account, with a Workers role and nothing else ([Workers roles and permissions](https://developers.cloudflare.com/workers/authorization/workers/)):

| when | role | scope | why |
| --- | --- | --- | --- |
| Until the first deploy succeeds | Workers `Admin` | Workers product (all Workers) | Creating a Worker that does not exist yet needs product-level `Admin` |
| After it | Workers `Editor` | the Worker `ovr` only | Enough to deploy and roll back an existing Worker |

No zone permission: `Workers Routes Write` is only for routes and custom domains, and `ovr` uses `workers.dev`. No KV, R2, account settings, user details or memberships permission: the Worker has no bindings and the account ID is given explicitly. The **Edit Cloudflare Workers** template that Cloudflare's [GitHub Actions guide](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/) suggests also works, but grants much more.

The narrow token was not tried. If a deploy fails with an authentication error after narrowing, widen the role to `Editor` on the Workers product and read the error again.

## How a deploy happens

A push to `main`, or a manual run of **Actions** > **deploy** on `main`, starts `.github/workflows/deploy.yml`:

1. The `check` job runs `.github/workflows/check.yml`, the same checks as a pull request.
2. The `deploy` job, only for `refs/heads/main` and only if the checks passed, builds and runs `wrangler deploy` with the two environment secrets.
3. It reads the address from wrangler's output and runs `.github/scripts/smoke.sh` against it: `/api/health` answers, and `/`, `/session`, `/sw.js` and the main script are byte for byte the files of this build, with the right content type, the content security policy and `no-cache` on `/sw.js`. An older version still being served fails it. It retries for two minutes or more. It does not see a change that is only in the Worker code.

One deploy runs at a time and a running one is never cancelled. If several merges land meanwhile, only the newest waits ([concurrency](https://docs.github.com/en/actions/concepts/workflows-and-actions/concurrency)).

### First deploy

The token must have Workers `Admin`. If the account has no `workers.dev` subdomain, wrangler asks to register one, answers no because CI is not interactive, and fails with a link to `https://dash.cloudflare.com/<account-id>/workers/onboarding`. Register it and run the workflow again. A new subdomain can take a few minutes to answer, so a smoke test failure on the first run may only need **Re-run failed jobs**. Repeating a run stops if `main` moved since, so it cannot publish older code over newer: start a new run on `main` instead.

## See it

- **Actions** > **deploy** shows every run.
- The repository's **Deployments** page lists `production` with the address of the site.
- The Cloudflare dashboard, **Workers & Pages** > `ovr` > **Deployments**, lists versions.

## Roll back

A failed smoke test fails the workflow and does not roll back: the new version stays live. To go back ([rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)):

1. In the dashboard, **Workers & Pages** > `ovr` > **Deployments**, open the menu of the last good version and select **Rollback**.
2. Or from a terminal. Set both variables first, so wrangler can not use another account it is logged in to:

```sh
read -rs CLOUDFLARE_API_TOKEN && export CLOUDFLARE_API_TOKEN
export CLOUDFLARE_ACCOUNT_ID=<account id>
bunx wrangler deployments list --cwd applications/edge
bunx wrangler rollback <version-id> --message "why" --cwd applications/edge
unset CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID
```

3. Then revert or fix the commit on `main`, or the next merge publishes it again.

Only recent versions can be restored: the 100 most recent are kept. Tabs already open may still ask for files of the newer version.

## Rotate the token

1. Roll the token in the dashboard ([roll tokens](https://developers.cloudflare.com/fundamentals/api/how-to/roll-token/)), or create a new one with the same role. The old secret stops working.
2. `gh secret set CLOUDFLARE_API_TOKEN --env production`.
3. Run **Actions** > **deploy** on `main` and see it pass.

## Free plan limits

| limit | Workers Free | Ovr today |
| --- | --- | --- |
| Static asset requests ([billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)) | free and unlimited | the whole app |
| Worker requests ([limits](https://developers.cloudflare.com/workers/platform/limits/)) | 100,000 per day, resets at 00:00 UTC | only `/api/*`; over it those answer an error and the app keeps loading |
| CPU time per request ([limits](https://developers.cloudflare.com/workers/platform/limits/#cpu-time)) | 10 ms | one health route |
| Files per version ([limits](https://developers.cloudflare.com/workers/platform/limits/#static-assets)) | 20,000 | under 100 |
| Size of one file ([limits](https://developers.cloudflare.com/workers/platform/limits/#static-assets)) | 25 MiB | largest is the room mode engine file `xr-slam.js`, 5.5 MB |
| Worker logs ([pricing](https://developers.cloudflare.com/observability/pricing/)) | 0.5 GB a day, 7 days of retention, ingestion stops at the limit | `/api/*` only |

GitHub Actions is free on standard GitHub runners for public repositories ([billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)). Nothing in `wrangler.jsonc` needs a paid plan.

## Caching

`/assets/*` is hashed and immutable. `/sw.js` and the HTML revalidate. `pictures.json` and the 3D models under `/models/` are not hashed, so they keep Cloudflare's default, `max-age=0, must-revalidate` with an `ETag`: the browser asks each time and gets an empty `304` when nothing changed ([headers](https://developers.cloudflare.com/workers/static-assets/headers/)).

The build emits `sw.js` with a versioned cache of the shell assets. The page is cached as `/`, because Cloudflare redirects `/index.html` and a redirected answer cannot open the app offline. With a connection the page comes from the network. A new worker takes over, and removes the old cache, once every open tab of the app is closed.

## Local check

```sh
bun run build
bunx wrangler dev --cwd applications/edge
bash .github/scripts/smoke.sh http://localhost:8787
```

`bun run build` only does a dry run. The `deploy` script refuses to run without `CLOUDFLARE_ACCOUNT_ID`. `bun run dev` serves the web app on port 5173 and proxies `/api` to the Worker on port 8787.
