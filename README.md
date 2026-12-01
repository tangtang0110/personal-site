# Personal Site

A personal homepage: light, soft cards, hand-written HTML and CSS. No build step, no dependencies.

## Structure

```
index.html     the page
styles.css     all styles
server.js      zero-dependency static server (listens on $PORT)
build_fn.py    bundles the page into fn/worker.js for Edge Functions
fn/worker.js   generated; do not edit by hand
```

## Run locally

```bash
node server.js          # http://localhost:3000
```

Or open `index.html` directly in a browser.

## Make it yours

Replace the placeholders in `index.html`:

| Placeholder | Where |
| --- | --- |
| `Your Name` | `<title>`, brand, hero heading, footer |
| `YN` | avatar initials |
| `you@example.com` | contact card, `mailto:` link |
| `@yourname` | GitHub and X links |
| 中国 · 上海 | hero meta list |
| 项目一号 / 二号 / 三号 | work cards |

The numbers in the hero (`5+`, `20+`) and the copy in About / Skills are placeholders too.

## Deploy

Two supported paths on Altare. App Hosting is the primary one; Edge Functions is
the fallback that needs no GitHub connection.

### App Hosting (from GitHub)

Every push to the deploy branch builds and goes live.

- Runtime: Node.js
- Build: none
- Start: `node server.js` (reads `$PORT`, binds `0.0.0.0`)

### Edge Function (no GitHub needed)

Edge Functions only upload `.js/.ts/.mjs/.json/.wasm/.txt/.html`, so the
stylesheet is inlined before the page is embedded in the worker:

```bash
python build_fn.py
altr functions create personal-site --dir fn --main worker.js
```
