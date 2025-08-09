# L’Oréal Product-Aware Routine Builder

Fully working routine builder that matches the course rubric:

- ✅ Product selection with visual state + selected list
- ✅ Product description modal
- ✅ Generate routine via Cloudflare Worker (API key hidden)
- ✅ Follow-up chat with conversation memory
- ✅ Persist selections with localStorage (clear/remove supported)
- ✅ Product search + category filter
- ✅ RTL layout toggle (bonus)
- ✅ Clean UI using brand colors (#ff003b, #e3a535)

## Setup (GitHub Pages)
1. Put these files at the **repo root** (index.html in /).
2. Commit & push. Enable Pages: Settings → Pages → Source: `main` / `(root)`.
3. Visit your site at `https://<username>.github.io/<repo-name>/`.

## Cloudflare Worker
1. Create a Worker and set **OPENAI_API_KEY** in Worker → Settings → Variables (secret).
2. Deploy the `RESOURCE_cloudflare-worker.js` code as your worker.
3. Copy the Worker URL and set it in `script.js` → `WORKER_URL` constant.
4. Ship it. (No API key in the browser, ever.)

---
Generated 2025-08-09T01:22:49.822797Z
