# pieterwinne.com — Hugo site



## Quick start

```sh
hugo server                                       # dev server with live reload → http://localhost:1313
hugo build --minify --cleanDestinationDir --gc    # production build → public/
```

Deploy the `public/` folder to any static host (Netlify, Cloudflare Pages,
GitHub Pages, S3…). `baseURL` is set to `https://pieterwinne.com/` in `hugo.toml`
— change it if the site lives elsewhere. Make sure the host serves `404.html`
for unknown paths (Netlify/Cloudflare Pages/GitHub Pages do this automatically;
S3 + CloudFront needs a custom error rule) and forces HTTPS with one canonical
host (www vs non-www redirect). Fingerprinted assets in `public/css/` are safe
to cache immutably; keep HTML caching short.

## Where things live

| Path | Purpose |
| --- | --- |
| `data/site.yaml` | **All copy and content.** Nav, hero, pillars, stats, about, contact, footer. Edit here first. |
| `layouts/partials/*.html` | Section templates (hero, marquee, pillars, stats, about, cta, footer). |
| `layouts/_default/baseof.html` | HTML shell. |
| `assets/css/main.css` | Full design system (tokens at the top: colors, fonts, spacing). |
| `assets/js/main.js` | Header scroll state, mobile nav, scroll reveals, stat count-up. |
| `assets/images/` | Source photos (transparent cutouts) + generated `og.png`. |
| `static/favicon.svg` | Favicon. |
| `static/apple-touch-icon.png` | iOS home-screen icon (180×180, generated). |
| `tools/make_og.py` | Regenerates the 1200×630 social share card from the hero cutout. |
| `tools/make_apple_icon.py` | Regenerates the iOS icon from the favicon design. |

## Content notes

- Facts sourced from the Feb 2025 Wayback snapshot of pieterwinne.com plus the
  official EOS Implementer profile (implementer.eosworldwide.com/pieter-winne/):
  50+ leadership teams, 400+ sessions, $25M→$130M growth, 75th Ranger Regiment,
  contact email/phone, LinkedIn.
- Primary CTA everywhere: Calendly (`calendly.com/pieterwinne`).
- The footer includes an EOS® trademark attribution line — keep it when editing.
- Photos are transparent PNG cutouts sized for the framed hero panel and the
  About portrait frame. If replacing them, keep a portrait-orientation cutout
  or adjust `object-fit`/`aspect-ratio` in `main.css`.

## SEO

**On-page (implemented):**

- Keyword-targeted `<title>` and meta description — edit in `content/_index.md`
  and keep `params.description` in `hugo.toml` in sync (it feeds the JSON-LD)
- Canonical URL, full Open Graph set (incl. `og:image:alt`, `og:locale`),
  Twitter summary_large_image card
- JSON-LD `Person` schema: services (OfferCatalog), `areaServed`
  (Southeast Michigan cities), `knowsAbout`, contact, `sameAs` profiles
- `robots.txt` (allow all + sitemap reference) and `sitemap.xml` in `public/`
- One `<h1>`, semantic section structure, descriptive image alt text,
  explicit image `width`/`height` (no layout shift)
- Performance: WebP images, minified + fingerprinted CSS/JS, `font-display:
  swap`, `fetchpriority="high"` on the hero image, preconnected fonts
- The 404 page sends `noindex`

**Off-page checklist (do these when deploying):**

1. Build with `hugo build --minify --cleanDestinationDir --gc` (drops stale assets)
2. Verify the domain in Google Search Console and submit `sitemap.xml`
3. Import into Bing Webmaster Tools (one click from Search Console)
4. Create/match a Google Business Profile for Winne Acres / Pieter Winne —
   keep name, phone (810-280-3351), and Marine City location identical to
   the site (NAP consistency matters for local ranking)
5. Serve over HTTPS and pick one canonical host (www vs non-www) with a
   redirect — `baseURL` in `hugo.toml` must match it
6. Ask past clients (50+ teams) for Google reviews

## Regenerating the OG image

```sh
python3 tools/make_og.py   # requires Pillow
```
