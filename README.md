# Boodmo FBB Tracker

Self-hosted dashboard to track Fulfilled-by-Boodmo parts inventory for Maruti Gypsy and Skoda Octavia. No Claude tokens consumed — runs entirely on Vercel serverless functions.

## What it does

- **Auto-fetches** FBB catalog from Boodmo API twice daily (6 AM, 6 PM IST via Vercel Cron)
- **Diffs** between snapshots: new parts, dropped parts, price changes, stock movements
- **Search** the current catalog with filters (name, category, brand, OEM-only)
- **Watchlist** — add parts you're looking for, get notified when they appear in FBB

## Tracked vehicles

| Vehicle | Modification ID |
|---------|----------------|
| Maruti Gypsy 1.3L 4WD MT | 72866 |
| Skoda Octavia 2.0L TDI Elegance AT | 74835 |
| Skoda Octavia 2.0L TDI Style MT | 76193 |

## Setup

### 1. Create Vercel KV store

1. Go to your Vercel dashboard → Storage → Create → KV
2. Connect it to your project
3. This gives you `KV_REST_API_URL` and `KV_REST_API_TOKEN` env vars automatically

### 2. Set environment variables

In Vercel project settings → Environment Variables:

```
API_KEY=<any-secret-string-you-choose>
CRON_SECRET=<generate-a-random-string>
```

The `API_KEY` is used for manual fetch triggers from the dashboard.
The `CRON_SECRET` is auto-set by Vercel for cron job authentication.

### 3. Deploy

```bash
# Clone this repo
git clone <your-repo>
cd boodmo-fbb-tracker

# Install deps
npm install

# Deploy to Vercel
npx vercel --prod
```

Or just push to GitHub and connect it to Vercel — it'll auto-deploy.

### 4. First fetch

After deployment, trigger the first fetch manually:

```
https://your-app.vercel.app/api/fetch?vehicle=gypsy&key=YOUR_API_KEY
```

Do this twice (with a few hours gap) to see the first diff.

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/fetch?vehicle=gypsy&key=API_KEY` | GET | Fetch and store new snapshot |
| `/api/diff?vehicle=gypsy` | GET | Diff latest vs previous snapshot |
| `/api/search?vehicle=gypsy&q=bush` | GET | Search current catalog |
| `/api/snapshots?vehicle=gypsy` | GET | List snapshot history |
| `/api/watchlist?vehicle=gypsy` | GET | View watchlist with stock status |
| `/api/watchlist` | POST | Add/remove watchlist items |
| `/api/cron/fetch` | GET | Cron endpoint (auto-called by Vercel) |

### Search parameters

- `q` — search in part name, number, slug
- `category` — filter by category substring
- `brand` — filter by brand name
- `oem=true` — OEM parts only
- `maxPrice=500` — max price filter
- `minStock=5` — minimum stock filter

## Adding more vehicles

Edit `src/lib/boodmo.js` — add to the `VEHICLES` object:

```js
const VEHICLES = {
  gypsy: { name: "Maruti Gypsy 1.3L 4WD MT", modificationId: 72866 },
  // Add more:
  eeco: { name: "Maruti Eeco", modificationId: XXXXX },
  zen: { name: "Maruti Zen 1.0L", modificationId: 72829 },
};
```

To find modification IDs, check Boodmo catalog URLs:
`boodmo.com/catalog/CATEGORY/MODID-brand_model-variant/`

## Known Boodmo API behavior

- Rate limits at ~50 requests/minute. The fetcher uses 1s delays between pages.
- Part numbers are truncated in list API (`093...003`). Full numbers need the detail endpoint.
- `fulfilledByBoodmo=1` filter returns only FBB items (dispatch_days=0, Boodmo warehouse).
- API requires browser-like User-Agent header.

## Costs

- **Vercel free tier**: Covers this easily (serverless functions, cron, KV)
- **Vercel KV free tier**: 256MB, 30K requests/month — more than enough for daily snapshots
- **Boodmo API**: Free (unofficial), no auth needed
