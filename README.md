# Academic Portfolio (VitePress)

A minimalist, fast academic portfolio site built with VitePress, for a PhD → Postdoc transition in Computational Electromagnetics and Perovskite Solar Cell materials.

## Quick start

```bash
npm install
npm run dev       # local dev server, usually http://localhost:5173
npm run build     # production build → .vitepress/dist
npm run preview   # preview the production build locally
```

## Before you deploy — replace these placeholders

- All bracketed text like `[Your Name]`, `[YOUR_EMAIL]`, `[YOUR_ORCID_LINK]` across `index.md`, `research.md`, `cv.md`, `publications.md`, and `.vitepress/config.mts`.
- Add your real CV PDF to `public/CV_[Your_Name].pdf` (and rename the file references in `index.md` / `cv.md` to match).
- Add real figures referenced in `research.md` (`/research-project-1.png`, etc.) to the `public/` folder.
- Edit the publication entries in `.vitepress/theme/components/PublicationList.vue`.
- If deploying to `https://<username>.github.io/<repo>/`, set `base: '/<repo>/'` in `.vitepress/config.mts`.

## Deployment (GitHub Pages)

1. Push this project to a new GitHub repository.
2. In the repo, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main` — the included workflow at `.github/workflows/deploy.yml` builds and deploys automatically.
4. Your site will be live at `https://<username>.github.io/<repo>/` (or your custom domain, if configured).
