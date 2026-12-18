# Deploy

How to put the PWA and the Worker on Cloudflare's free plan. All of it runs on one Worker at one `workers.dev` address: the Worker serves the built PWA from `applications/web/dist` and answers `/api/*`.

## One-time setup

Franco does these steps once.

1. Create a free Cloudflare account at <https://dash.cloudflare.com/sign-up>.
2. Find the account ID in the Cloudflare dashboard and keep it for step 4.
3. Create an API token at **My Profile** > **API Tokens** > **Create Token** and select the **Edit Cloudflare Workers** template. Scope it to your account and give it no extra permissions. The template grants exactly:
   - Zone, Workers Routes: Write
   - Account, Workers Scripts: Write
   - Account, Workers KV Storage: Write
   - Account, Workers Tail: Read
   - Account, Workers R2 Storage: Write
   - Account, Account Settings: Read
   - User, User Details: Read
   - User, Memberships: Read
4. In the GitHub repository, go to **Settings** > **Secrets and variables** > **Actions** and add two repository secrets:
   - `CLOUDFLARE_API_TOKEN`: the token from step 3.
   - `CLOUDFLARE_ACCOUNT_ID`: the account ID from step 2.
5. Add the Worker secrets. Run these from `applications/edge` after `bunx wrangler login`, and paste each value when prompted:
   - `bunx wrangler secret put OPENAI_API_KEY`
   - `bunx wrangler secret put GEMINI_API_KEY`

   `OPENAI_API_KEY` is the primary live engine key and `GEMINI_API_KEY` is the free fallback. No Worker code reads either secret yet; they are ready for step 1 of the plan. Never put them in `applications/web`, in a `VITE_` variable, in `wrangler.jsonc` or in a commit.

## Deploy

1. Merge the change to `main`.
2. In GitHub, go to **Actions** > **deploy** > **Run workflow**, choose `main` and run it.
3. The workflow runs the same checks as CI, then `wrangler deploy`. It reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from the repository secrets and does not print them.
4. Wrangler prints the address, `https://ovr-edge.<your-subdomain>.workers.dev`. Open it on a phone and allow the camera.

The deploy is manual only for now. Deploying on every push to `main` comes after Phase 1 works.

## Local check

```sh
bun run build
bunx wrangler dev --cwd applications/edge
curl -s localhost:8787/api/health
```

Then open `http://localhost:8787/` and `http://localhost:8787/session`. Both return the PWA. `bun run dev` serves the web app on port 5173 and proxies `/api` to the Worker on port 8787.
