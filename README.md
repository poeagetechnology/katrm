# KATRM Groups website

Built with React and Vite, styled with Tailwind CSS. Needs Node 22.22.2 or newer.

```bash
npm install
npm run dev      # development server at http://localhost:3000
npm test         # tests (Vitest)
npm run build    # production build into build/
npm run preview  # serve the production build locally
```

## 3D pages

Home, Construction, Sports Club & Cycling and Photography each open with a scene driven by scrolling.

- `src/three/ScrollStage.jsx` pins the section, tracks scrolling and falls back to a still image without 3D.
- `src/three/*Scene.js` hold the scenes. `model(name)` in `src/three/assets.js` loads a `.glb` or `.gltf` from `public/assets/models/`.
- `src/three/rider.js` loads the cyclist (desktop or phone model, one per device); `src/three/cameraBack.js` is the camera's opening back; `src/three/macro.js` is the close-up focus blur on Home.
- `src/audio/ambience.js` is the one soundscape: leaves and sparrows (`MOODS` sets the balance per page), story effects and the ride's loops. `src/audio/cues.js` says which sound belongs to which moment; `src/audio/storySound.js` drives them from the progress on screen. `src/audio/sound.js` handles the sound switch.
- `src/three/surroundings.js` shows a photographed panorama behind each scene and lights the scene with it.
- `src/siteConfig.js` holds the facts shown on the site. Founding year, project count and total distance are `null` until the owner confirms them, and stay off the site while they are.
- `tools/` rebuilds the dressed cyclist, the camera textures and the ambient sounds from `asset-sources/`. `prepare-environments.cjs`, `prepare-sounds.cjs` and `compose-sprigs.cjs` remake the panoramas, effects and leaf twigs; each file says what it needs at the top.
- `src/Pages/PhotographyPage.jsx`: add photos to `filmRoll` to lengthen the film and gallery.
- `public/stills/` holds the images used without 3D and in the before/after slider. They are screenshots of the scenes, so take them again after changing a scene.
- `public/assets/CREDITS.md` lists the textures, models, panoramas and sounds, with their licences. Some sounds need the credit that the footer shows: keep it.
- Styles are in `src/styles/`.

## Deployment

`npm run build` writes a static site to `build/`. Upload that folder to any static host.

### Single domain (default)

1. Point `www.katrm.com` at the host and switch on HTTPS. Redirect `katrm.com` and `http://` to `https://www.katrm.com`.
2. Add a rewrite so every unknown path returns `index.html`. Without it, opening `/construction` directly gives a 404.

| Host | Rewrite |
| --- | --- |
| Netlify | `public/_redirects` containing `/*  /index.html  200` |
| Vercel | `vercel.json` containing `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }` |
| Apache | `public/.htaccess` containing `FallbackResource /index.html` |
| Nginx | `location / { try_files $uri $uri/ /index.html; }` |

If the public address is not `https://www.katrm.com`, change `url` in `src/siteConfig.js`, the tags in `index.html`, `public/sitemap.xml` and `public/robots.txt`.

### Business subdomains (optional, off by default)

With this on, `construction.katrm.com`, `cycling.katrm.com` and `photography.katrm.com` open their business page, canonical links point to those addresses, and "Home" leads back to `www.katrm.com`. None of the DNS below has been set up yet.

1. Create a file `.env.production` containing `VITE_ROOT_DOMAIN=katrm.com`, then run `npm run build`.
2. In DNS, add a `CNAME` record for each of `construction`, `cycling` and `photography`, pointing to the same place as `www`.
3. In the hosting panel, add the three names to the same site and issue HTTPS certificates for them (or one wildcard certificate for `*.katrm.com`).
4. Keep the same SPA rewrite on all of them.
5. In `public/sitemap.xml`, replace the three business addresses with the subdomain ones, and verify each subdomain in Google Search Console.

To try it on your own computer, run `VITE_ROOT_DOMAIN=localhost npm run dev` (PowerShell: `$env:VITE_ROOT_DOMAIN='localhost'; npm run dev`) and open `http://construction.localhost:3000` in Chrome or Edge.

The names are listed in `src/subdomains.js`. Sound preference is saved per subdomain.

`legacy/` holds the earlier static HTML page and its notes. The app does not use it.
