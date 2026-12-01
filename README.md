# Personal Site

A personal homepage: light, soft cards, hand-written HTML and CSS. No build step, no dependencies.

## Structure

```
index.html    the page
styles.css    all styles
server.js     zero-dependency static server (listens on $PORT)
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

Hosted on Altare App Hosting from this repository. Every push to the deploy branch builds and goes live.

- Runtime: Node.js
- Build: none
- Start: `node server.js` (reads `$PORT`, binds `0.0.0.0`)
