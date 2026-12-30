# Brett Haas — Portfolio

[![Deploy Next.js site to Pages](https://github.com/bthaas/bthaas.github.io/actions/workflows/deploy.yml/badge.svg?branch=source)](https://github.com/bthaas/bthaas.github.io/actions/workflows/deploy.yml)

[Visit the live portfolio](https://www.bretthaas.com)

![Brett Haas portfolio preview](./public/icarus-atlas/hero-social-1600.webp)

An interactive software-engineering portfolio built around an editorial atlas
metaphor. The site presents applied AI research, production engineering work,
selected projects, and a tactile skills playground through accessible,
progressively enhanced motion.

## Highlights

- A draggable four-route portfolio gateway with keyboard navigation.
- A responsive career timeline and interactive project spiral.
- GSAP- and Lenis-driven motion with reduced-motion and no-JavaScript fallbacks.
- Lazy React Three Fiber scenes with local Draco decoding and bounded rendering.
- A statically exported Next.js site deployed to GitHub Pages.

## Stack

- Next.js 16, React 19, and TypeScript
- GSAP, ScrollTrigger, and Lenis
- React Three Fiber, Drei, and Three.js
- Matter.js for the skills workbench
- Vitest, Testing Library, and Playwright
- Blender-generated GLB assets with Draco compression

## Architecture

The App Router statically exports the homepage, four portfolio screens, three
project case studies, the sitemap, and the 404 page. Copy and project data live
in `content/`; reusable motion math lives in `lib/`; browser choreography is
bundled from `src/atlas/`; and interactive scenes live in `components/scenes/`.

The committed GLBs and responsive images are sufficient to run the site.
Blender and the local visual-reference archive are only needed when rebuilding
procedural assets. That archive is intentionally ignored by Git.

## Local development

Node.js 22 and npm are required.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To build and serve the same static export used by GitHub Pages:

```bash
npm start
```

## Quality gates

```bash
npm run verify        # unit tests, typecheck, production build
npm run test:coverage # coverage thresholds (80% minimum)
npm run test:e2e      # Chromium, Firefox, desktop WebKit, iPhone WebKit
```

Useful supporting commands:

```bash
npm run build:atlas
npm run prepare:deployment
npm run serve:deployment
```

The experience retains complete reading order and navigation without WebGL,
under reduced motion, and when client-side enhancements are unavailable.

## Deployment

`source` is the source-of-truth branch. Pushes to it run the verification gate,
prepare the versioned static assets, and deploy `out/` through GitHub Pages.
The custom domain is [www.bretthaas.com](https://www.bretthaas.com).

### Automatic undo

Each build writes the commit it came from to
[/version.txt](https://www.bretthaas.com/version.txt). Agents merge with the
`hands-off` command, which waits for that commit to go live, checks the pages
listed in `.hands-off.json` and reverts the merge if the new version is broken.
A change to the deploy setup itself is merged by hand. The Worker in `edge/`
deploys separately, so this doesn't cover it.

### Agent-readable content

`npm run prepare:deployment` also writes `/llms.txt` and a Markdown twin of
every page (`/index.html.md`, `/about.md`, `/projects/<id>.md`, …) from
`content/`, following [llmstxt.org](https://llmstxt.org/).

GitHub Pages cannot vary responses by `Accept`, so a Cloudflare Worker in
`edge/` sits in front of it on the proxied zone. It serves the Markdown twin
for `Accept: text/markdown`, adds `Vary: Accept`, returns a Markdown 404 for
missing pages, and answers `406` when nothing acceptable exists. The local
preview server runs the same gateway, so `npm start` behaves like production.
Deploy or update the Worker separately with Cloudflare credentials:

```bash
npx wrangler@4 deploy --config edge/wrangler.toml
```

The Worker falls back to the untouched origin response if negotiation fails.
In the Cloudflare dashboard, set the route's request-limit failure mode to
fail open, and add Worker-less routes for asset prefixes such as
`www.bretthaas.com/static-v1/*`, `/icarus-atlas/*`, and `/models/*` so assets
do not count against the Free plan's daily request limit.

Verify after deploying:

```bash
curl -sS -i -H 'Accept: text/markdown' https://www.bretthaas.com/
curl -sS -i -H 'Accept: text/markdown' https://www.bretthaas.com/missing-page
```

## Source components

The components in `components/bits/` are source-vendored and customized for this
site. See their local guide before updating them.

## Rights

© 2026 Brett Haas. This repository is published for portfolio review and is not
licensed for reuse. No open-source license is granted for the source code,
writing, artwork, videos, or generated assets.
