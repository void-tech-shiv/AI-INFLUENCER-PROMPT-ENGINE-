# AI Influencer Prompt Engine

v0.4.0 — universal browser prompt studio. Run `npm run build`, `npm test`, `npm start`, then open http://localhost:8080. Static directory: `public`. No API keys. Provider adapters produce text, not API requests or guaranteed provider acceptance. Reference preview is local and temporary; attach the same image separately on the AI platform. Saved profiles and history remain in browser storage. Catalogs are compositional, not individually visually verified. Reel mode adds a video concept, not a rendered video. No live trend integration yet.

`npm run build` additionally creates `dist/worker.mjs`, a self-contained Cloudflare Worker module. Deploy using authorized Cloudflare tooling; no credentials are committed. `/health` reports the bundle version.

Social copy is generated from local templates; trend direction is manually supplied, not scraped or verified as current. Review all captions and alt text against the actual generated image.
