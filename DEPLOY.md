# Deploy FORTITE Online with Cloudflare

Your Cloudflare Workers + Durable Objects multiplayer server is ready in `src/index.ts` and `cloudflare.config.ts`.

## 1. Install Node.js & the Cloudflare CLI (`cf`)

1. Install **Node.js 22.18 or newer** from https://nodejs.org/
2. Open a new PowerShell window in this folder and install `cf`:
   ```powershell
   npm install --global cf
   ```
3. Sign in to your free Cloudflare account:
   ```powershell
   cf auth login
   ```

## 2. Test Online Multiplayer Locally

```powershell
cf dev
```

Open the printed URL in **two browser tabs**, enter different usernames & skins, type the **same Room Code** (e.g. `SQUAD`), click **JOIN**, and click **READY UP**!

## 3. Publish Live to the Internet

```powershell
cf deploy
```

Cloudflare will print your live public URL (like `https://fortite.<your-subdomain>.workers.dev`). Share that link and a Room Code with anyone—they can play together in real time from anywhere!
