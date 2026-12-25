# Deploying and maintaining the portfolio (free)

The site builds to plain static files (`.vitepress/dist`), so any static host works. Below: the recommended setup, alternatives, and the services that make an academic site discoverable. Free-tier limits change; check each provider's pricing page before relying on a specific number.

## Recommended: GitHub Pages + GitHub Actions (free, already configured)

Everything is in the repository already:

| Workflow | What it does |
|---|---|
| `.github/workflows/deploy.yml` | On every push to `main`: tests, compiles the CV PDFs with Tectonic, builds and publishes to GitHub Pages |
| `.github/workflows/ci.yml` | On pull requests and other branches: tests, validation and a build, with no deploy |
| `.github/workflows/scholar-sync.yml` | Every Monday: syncs Google Scholar, commits changed citation data, which triggers a redeploy |

### One-time setup (about 10 minutes)

1. Create a **public** repository on GitHub (Pages is free for public repositories). Name it `<username>.github.io` for the address `https://<username>.github.io/`, or any name, e.g. `academic-portfolio`, for `https://<username>.github.io/academic-portfolio/`. Both work without code changes.
2. Push this project. The workflows deploy from `main`; your local branch is `master`, so rename it first:
   ```bash
   git branch -M main
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Watch the run under the **Actions** tab. When it finishes, the site is live.
5. Put the final address in `data/profile.json` → `site.url` (for example `https://<username>.github.io`). That turns on canonical URLs, the sitemap and social preview images even when building outside GitHub.

The repository is public. That is normal for academic sites, but keep private material out of it. `data/profile.json` → `privacy` already hides phone, address, personal details and referee emails on the website, though the raw TeX files remain readable in the repository.

### Custom domain (optional, about US$10–15/year)

A personal domain (e.g. `minhazmahmood.com` or `.net`) looks more professional than `github.io` and survives any change of host.

1. Buy the domain from a registrar that sells at cost (Cloudflare Registrar, Porkbun or Namecheap).
2. GitHub **Settings → Pages → Custom domain**: enter it and tick **Enforce HTTPS**.
3. Add the DNS records GitHub shows: four `A` records for the apex plus a `CNAME` for `www`.
4. Set `site.url` in `data/profile.json` to the new address and push.
5. Free extra: **Cloudflare Email Routing** forwards `contact@yourdomain` to any inbox. This gives you a permanent contact address after your UKM student email expires.

## Alternatives (all free tiers)

| Host | Why choose it | Setup |
|---|---|---|
| **Cloudflare Pages** | Very fast global CDN, generous free bandwidth, preview URL for every branch | Connect the GitHub repo. Build command `npm run build`, output `.vitepress/dist`, environment variable `NODE_VERSION=22` |
| **Netlify** | Deploy previews for pull requests, simple custom domains | Connect the repo; `netlify.toml` is already configured |
| **Vercel** | Similar to Netlify. The free Hobby plan is for non-commercial use, which suits a personal academic site | Import the repo; `vercel.json` is already configured |

These hosts have no TeX engine, so they publish the committed PDFs in `assets/`. With them, run `npm run data:render-cv-pdf` locally after editing a CV, then commit the PDFs. GitHub Pages compiles the PDFs itself.

Use only one host for production, so there is one canonical address for search engines and citations.

## Make the site findable (free professional services)

| Service | Action |
|---|---|
| **Google Search Console** | Verify with the HTML-tag method: copy the token into a repository variable named `GOOGLE_SITE_VERIFICATION` (Settings → Secrets and variables → Actions → Variables) and redeploy, or use the DNS method and submit `https://<your-site>/sitemap.xml` |
| **Bing Webmaster Tools** | Import from Search Console with one click |
| **ORCID** | Add the site under *Websites & social links* and keep works synced (ORCID can import from Crossref automatically) |
| **Google Scholar profile** | Set *Homepage* to the site URL |
| **ResearchGate / LinkedIn** | Put the site URL in the profile and contact info |
| **Email signature** | Link the site and the stable CV link `https://<your-site>/files/CV_2026.pdf` |
| **Privacy-friendly analytics** (optional) | Cloudflare Web Analytics or GoatCounter: free, cookie-free, no consent banner needed |
| **Uptime alert** (optional) | UptimeRobot free plan emails you if the site goes down |

The site already emits schema.org `Person` and `ScholarlyArticle` structured data, Open Graph tags and a sitemap. Search engines can then link the site to your publications.

## Keeping it updated without hassle

**From any browser, no installs:** open the repository on GitHub, press `.` to open the web editor (or use the pencil icon on a file), edit `data/news.json`, `data/profile.json`, `data/research.json` or one of the optional section files (`data/talks.json`, `data/teaching.json`, `data/service.json`, `data/methods.json`; formats in the README), and commit. An empty optional file simply keeps its block hidden. The site redeploys in about two minutes. If a JSON mistake breaks validation, the deploy stops and the live site stays as it was. GitHub emails you about the failed run.

**On your computer**, for new papers and CV changes, `portfolio.bat` (menu options 2 and 6) runs the steps below with confirmations. By hand:

```bash
npm run pub:add -- 10.xxxx/your-new-doi --topics "Topic A, Topic B"
npm run dev        # check it looks right
npm run check
git add -A && git commit -m "Add new paper" && git push
```

**Citations** refresh weekly by themselves. A live sync also stores citations per year, which switches on the citations-per-year chart in the Publications section; until then the chart stays hidden. Google Scholar sometimes blocks cloud servers with a CAPTCHA. The Action then commits nothing and shows a warning, and the tooling never tries to get around the CAPTCHA. When that happens, double-click `portfolio.bat` and choose **1** (or run `portfolio sync`): it loads your profile in a visible Chrome window, rebuilds the data, and after a Y/N prompt commits, pushes and waits for the deploy. Without Windows, run `npm run data:sync-scholar:browser`, then commit and push.

**When the PhD is conferred:**
1. `data/profile.json`: set `careerStage` to `phd-graduate` (or `postdoc` once appointed); update the role headlines, `affiliation`, `researchStatement`, `thesis.status` and `availability`; replace the student email with a permanent one.
2. Update the education entry ("2023–present" becomes the award year) in the CV TeX files.
3. `npm run og-image`, then `npm run check`, commit and push.

**After a conference, a teaching term or a review:** add one entry to `data/talks.json`, `data/teaching.json` or `data/service.json` (from the GitHub web editor is fine). The CV section shows the new block on the next deploy.

**Before an application deadline:** run `npm run data:validate:strict` and `npm run doctor` to catch missing DOIs, unknown citation counts, unbuilt PDFs or an empty `site.url`.
