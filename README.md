# DJ Boone Adventures

Public draft homepage for the Crete travel-guide project, plus an unlisted friends-and-family trip hub.

**Live production site:** https://djbooneadventures.com  
Do not merge or deploy this draft until Daniel reviews it.

**Repo Netlify should use:** https://github.com/vlaka79/greece-adventure-2026

This folder *is* the site. No Node build.

## What lives where

- `/` — public Crete guide draft (`index.html`, styles in `/guide-assets/`)
- `/friends-and-family/` — unlisted personal adventures hub for friends and family
- `/trips/*` — existing trip logs; URLs stay the same

The friends-and-family path is hidden from the public homepage, sitemap, and `robots.txt`. Direct-link hiding is not a password wall.

## Netlify settings

- Repository: `vlaka79/greece-adventure-2026`
- Branch: `main`
- Build command: `python3 decode_media.py` (from `netlify.toml`)
- Publish directory: `.`

Git pushes currently skip Netlify builds (`ignore = "exit 0"` in `netlify.toml`). A manual publish hook is a separate action and should wait for Daniel’s explicit deploy OK.

## Files that must exist

- `index.html`, `guide-assets/guide.css`, `guide-assets/photos/`, `favicon.svg`
- `friends-and-family/index.html`
- `intro.mp4`, `intro.jpg`
- `photos/crete.jpg`, `photos/santorini.jpg`, `photos/athens.jpg`

Media is stored in the repo. `decode_media.py` can rebuild it from `b64/` during the Netlify build if a binary is missing.

Do not add `/* /index.html 200` redirects. That made Netlify serve HTML as the video and photos.
