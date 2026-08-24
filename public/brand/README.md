# Brand assets — Maxoto

This is `public/brand/` — everything here is deployed and publicly served, so it only holds
optimized, actually-used files:

- `logo.webp` — optimized icon + wordmark lockup, used in `src/components/Logo.tsx` (site header).
- `hero-1.webp` … `hero-5.webp` — optimized hero carousel slides, used in `src/components/Hero.tsx`.
- `/public/favicon.png` — cropped from the logo's wing mark.

The original, unoptimized source art (`Maxoto Logo.png`, `theme.png`) lives in `/brand-source/` at
the repo root instead — it's kept in git for future brand refreshes but isn't deployed, since nothing
references it and it's ~1.7MB uncompressed.

The `hero-*` and `logo.webp` files are re-encoded WebP versions of earlier PNG/JPEG drafts,
resized to the resolution they're actually displayed at. That cut the hero carousel payload from
~2 MB down to ~230 KB total, which was the main cause of slow image loads on Netlify. **Keep new
brand images this size or smaller** — a photo straight from a phone/AI tool is usually several MB
and needs resizing (~1200–1600px wide is plenty for a full-bleed web banner) and re-encoding as
WebP/JPEG before going in this folder.

Theme tokens (colors, fonts) live in `src/index.css` under `:root`. Current palette was sampled
directly from these files: primary/accent red `#ed222d`, near-black background `#060606`, card
surface `#141414`. Headings use "Oswald" (uppercase, tracked), body text uses "Poppins" — both
loaded via Google Fonts in `index.html`.

`netlify.toml` sets a 1-year immutable cache header on everything under `/brand/`. That means if
you replace an image but keep the same filename, visitors' browsers may keep showing the old
cached version for up to a year — **give the new file a different name** (e.g. `hero-1-v2.webp`)
and update the reference in code, rather than overwriting in place.
