# Deploy FORTITE Online with Cloudflare

Your Cloudflare Workers + Durable Objects multiplayer server is configured with **`wrangler.jsonc`**, **`src/index.ts`**, and **`public/`** (static game files).

## Option A: Deploy via GitHub (No Node.js Needed!)

1. Go to **https://dash.cloudflare.com/** and sign in.
2. Click **Workers & Pages** → **Create** → **Import a repository**.
3. Select **`santilopez7/fortite`**.
4. Leave the build command blank (or use `npx wrangler deploy` as the deploy command) and click **Deploy**.
5. Cloudflare will publish your live public URL (like `https://fortite.<your-subdomain>.workers.dev`).

## Option B: Deploy from Your PC (Requires Node.js)

```powershell
npx wrangler login
npx wrangler deploy
```

Share your live URL and a **Room Code** (e.g., `SQUAD`) with friends—click **JOIN**, pick your skin, enter your username, and click **READY UP**!
