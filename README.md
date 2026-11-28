# 🌼 Kinship Bloom

**Two names. One shared path.**  
Type any two people in your family tree—a green line wakes up at the ancestor they share, climbs both branches, and blooms behind their names.

> *We all know the moment at a holiday table or family reunion: someone laughs and asks, "Wait—how are the two of us actually related?"*  
> **Kinship Bloom** turns that question into a quiet moment of wonder. No accounts, no subscriptions, no uploading your family's names to someone else's cloud. Just a single open-source web page and a plain file that belongs to your family forever.

[**▶ Play the Live Demo**](https://createwithhao.github.io/kinship-bloom/?lang=en) · [**＋ Start Your Family Tree**](https://createwithhao.github.io/kinship-bloom/?lang=en&start=1) · [简体中文](README.zh-CN.md)

![In the fictional Wells family, green paths start at Robin Wells, then yellow flowers bloom behind Hope Wells and Iris Wells.](assets/demo.gif)

---

## Why people love keeping their tree here

- **A moment of wonder, not a cold chart** — Watching two branches light up from a shared root reminds a room full of relatives that they grew from the same tree.
- **Yours forever, never in the cloud** — Everything runs 100% inside your browser, with bundled dependencies and zero third-party network calls. Your family's names are never uploaded, tracked, or locked behind a subscription.
- **Start with yourself in 30 seconds** — You don't need to know five generations back to begin. Type your own name (or your earliest known ancestor), tap **±** beside any name to add parents or children, and let the tree grow over time.
- **Three flowers with quiet meaning** — Choose golden **Rapeseed** (spring fields, the default), **Plum blossom** (resilience through winter), or **Lotus** (grace from deep roots). Your flower choice is saved right inside your tree file.
- **Built for multilingual & global families** — Works smoothly across English, nicknames, and even Chinese characters or pinyin initials, showing generation and parent so relatives with the same name never get mixed up.
- **Gentle by design** — Respects `prefers-reduced-motion` and holds the profile card back until the flowers finish blooming.

---

## Try it in 10 seconds

Open the [live demo](https://createwithhao.github.io/kinship-bloom/?lang=en) right in your browser:

1. Click **Play demo** to watch the search bar find **Hope Wells**, then **Iris Wells**—the path lights up from **Robin Wells** the moment the second name is confirmed.
2. Try searching any two names in the Wells family yourself to see where their branches meet.
3. Drag to pan, zoom in to explore, or click any name on the canvas to read their note without interrupting your comparison.

> *The Wells family is fictional—**Wells** calls to mind a shared spring of water, while **Hope** and **Iris** speak to possibility and new growth. Each person in the sample carries a short note on the meaning behind their name.*

---

## Bring it to your next family gathering

1. Open [**＋ Create my family tree**](https://createwithhao.github.io/kinship-bloom/?lang=en&start=1) and choose **Start with myself** or **Start with an ancestor**. One name is all it takes—no JSON file or tree title needed.
2. Tap **±** beside any person to add children or one parent with the same surname (**Father** or **Mother**). Once a parent is recorded, another cannot be added. Need to fix a mistake? Use **Delete this node** (with confirmation) to remove only that person and their links while keeping everyone else intact, or click **Continue editing my tree** to update names, nicknames, and stories.
3. Click **View tree**, then search and confirm any two people in turn to watch their branches bloom.
4. Pick your flower (**Rapeseed**, **Plum blossom**, or **Lotus**) and click **Download JSON**. Pass that single file around your family chat—or open it on a tablet at Thanksgiving, a wedding, or a reunion and let everyone type their own name.

> [!IMPORTANT]
> **Your draft lives only in this browser tab.** Click **Download JSON** before closing the page, and use **Open existing JSON** next time to pick up where you left off. Exploring a sample tree will never overwrite your draft—click **Continue editing my tree** to jump back in. If you self-host your tree on a public GitHub Pages site, remember that public files can be downloaded, so only publish data your family is happy to share.

---

## If this made someone at your table smile…

- **Give the repo a ⭐ Star** — it keeps Kinship Bloom bookmarked for your next family reunion and helps more families discover a free, private home for their stories.
- **Share it with a cousin or parent** — send them the [live demo link](https://createwithhao.github.io/kinship-bloom/?lang=en) or your exported JSON file so they can add the names and memories only they remember.
- **Fork & make it yours** — add your family's favorite flower, customize the palette, or host a private branch for your relatives.

---

## For developers & tinkerers

### Run locally

Clone or download this repository and serve `docs/` from the project root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Then open [http://127.0.0.1:8000/?lang=en](http://127.0.0.1:8000/?lang=en) (avoid double-clicking `docs/index.html`, as ES modules require HTTP). No build step, bundler, or API key required.

### JSON format

New trees save as a clean `people` array. Each person requires a unique `id` and `name`, can list one ID in `parents`, and accepts an optional `parentRole` (`father` or `mother`). An optional `focusId` marks the starting person:

```json
{
  "title": "Example family",
  "flower": "rapeseed",
  "focusId": "me",
  "people": [
    { "id": "me", "name": "Hope Wells", "parents": ["robin"], "parentRole": "mother" },
    { "id": "robin", "name": "Robin Wells" }
  ]
}
```

- **Optional fields:** `aliases`, `note`, and zero-based `generation` on each person; `flower` accepts `rapeseed`, `plum`, or `lotus` (defaults to `rapeseed`).
- **Legacy compatibility:** older nested `root`/`children` files—including the [English sample](docs/examples/family.en.json) and [Chinese sample](docs/examples/family.json)—still open cleanly. Editing relationships with **±** upgrades the next download to the `people` format while preserving any existing parents.
- **Scope:** lightweight local JSON format; not a GEDCOM importer.

### Deploy, test & contribute

- **GitHub Pages:** in **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/docs`.
- **Tests:** run `node --test` (Node.js 22+).
- **Architecture:** [tree parsing, search, and shared-ancestor logic](docs/model.mjs) stay cleanly separate from the [D3/SVG interface](docs/app.mjs). See [CONTRIBUTING.md](CONTRIBUTING.md).

---

Made with care by **[Zhuohao Wu](https://createwithhao.com)** ([@CreateWithHao](https://github.com/CreateWithHao)) · [MIT License](LICENSE) · [Third-party Notices](THIRD_PARTY_NOTICES.md)
