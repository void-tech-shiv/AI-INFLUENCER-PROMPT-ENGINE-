# AI Influencer Prompt Engine

v0.15.0 — universal browser prompt studio. Run `npm run build`, `npm test`, `npm start`, then open http://localhost:8080. Static directory: `public`. No API keys. Provider adapters produce text, not API requests or guaranteed provider acceptance. Reference images can be saved locally in IndexedDB; attach the same image separately on the AI platform. Saved profiles and history remain in browser storage. Catalogs are compositional, not individually visually verified. Reel mode adds a video concept, not a rendered video. No live trend integration yet.

`npm run build` additionally creates `dist/worker.mjs`, a self-contained Cloudflare Worker module. Deploy using authorized Cloudflare tooling; no credentials are committed. `/health` reports the bundle version.

Social copy is generated from local templates; trend direction is manually supplied, not scraped or verified as current. Review all captions and alt text against the actual generated image.

Text backups include profiles, prompt history and research notes, not images. Restore replaces local text data after confirmation. Reference images stay on the same browser/device and are never uploaded by this application.

Browser smoke tests run in GitHub Actions using Playwright Chromium. The browser dependency is test-only.

Research notebook stores user-supplied links and dates locally. External research links are shortcuts; no automatic retrieval or verification is performed. Schema 1 backups still restore without replacing existing research notes.

Output sizes are prompt targets, not a guarantee that external generators support them. Reference image export is a local download.

Batch planner produces up to 30 drafts, excluding saved history and duplicates within the batch. Keep at least one of outfit, pose or location on Random for multi-post plans. Duplication is checked on the complete outfit/pose/location combination. Head direction and gaze rotate independently when left on Random. Export does not reserve drafts in history.

The visual shell uses a warm editorial palette and the existing generated Aira examples as a decorative lookbook; upload and history data remain on this device.
