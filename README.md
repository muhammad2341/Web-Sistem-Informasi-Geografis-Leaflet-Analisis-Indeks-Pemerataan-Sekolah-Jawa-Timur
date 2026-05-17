Education Dashboard (React + Leaflet + Supabase)

Setup

1. Copy your Jawa Timur GeoJSON to `frontend/public/geojson/IDN_adm_2_kabkota.json` (create the `geojson` folder).
2. Create a `.env` file (locally) or set Vercel environment variables:
   - `VITE_SUPABASE_URL` = your supabase project URL (e.g. https://<project>.supabase.co)
   - `VITE_SUPABASE_ANON_KEY` = your public anon key

Run locally

```bash
cd frontend
npm install
npm run dev
```

Supabase schema (example)
See `../supabase/schema.sql` for example table `education_stats`. Adjust column names as needed.

Deployment

- Build: `npm run build`
- Deploy to Vercel and set the env vars in the Vercel dashboard.

Notes

- Do NOT commit service_role keys. Use serverless functions if you need privileged access.
- The app expects a table `education_stats` with columns described in `schema.sql`.
