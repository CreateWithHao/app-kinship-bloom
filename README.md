# 🌼 Kinship Bloom

[**Try v0.3.1**](https://createwithhao.github.io/app-kinship-bloom/?lang=en) · [Two-parent example](https://createwithhao.github.io/app-kinship-bloom/?lang=en&sample=branches) · [Download the offline app](https://github.com/CreateWithHao/app-kinship-bloom/releases/download/v0.3.1/Kinship-Bloom-v0.3.1.html) · [简体中文](README.zh-CN.md)

In v0.3.1, branches grow up from your ancestors on a full-width canvas. Choose a background, record family stories and export a relationship card with names hidden by default. The built-in background and card follow your bloom style. Custom photos stay on screen when you change flowers and are never exported. Download your JSON backup before leaving.

Run `node build-offline-v0.3.1.mjs` to build the standalone HTML. The main site serves a copy of that file as `docs/index.html`. [Versioned link](https://createwithhao.github.io/app-kinship-bloom/v0.3.1/?lang=en) · [Original CSV app](https://createwithhao.github.io/app-kinship-bloom/classic.html?lang=en)

## Original app and CSV import

**Two names. One shared path.**  
Type any two people in your family tree—a green line wakes up at the ancestor they share, climbs both branches, and blooms behind their names.

> Families today are smaller and more scattered across cities, countries, and time zones than ever before.  
> Yet something quiet endures: parents and grandparents carry three or four generations of names in their memory, hoping their children won't let those names fade once they're gone. And sooner or later, even the most forward-looking among us pauses to ask: *Who walked before me? How do the people I love trace back to the same root?*  
> **Kinship Bloom** is a quiet place to keep those names alive—open-source, private, and saved as a single file your family owns forever.

[**▶ Play the Live Demo**](https://createwithhao.github.io/app-kinship-bloom/classic.html?lang=en) · [**＋ Start Your Family Tree**](https://createwithhao.github.io/app-kinship-bloom/classic.html?lang=en&start=1) · [Import a spreadsheet](#start-with-a-spreadsheet) · [简体中文](README.zh-CN.md)

![In the fictional Wells family, green paths start at Robin Wells, then yellow flowers bloom behind Hope Wells and Iris Wells.](assets/demo.gif)

---

## Why keep your family's names here

- **Keep memories before they fade** — Sit down with a parent or grandparent for twenty minutes and record the names, nicknames, and a few lines about the people they still remember clearly.
- **A sense of belonging for the next generation** — Watching two branches light up from a shared ancestor turns a quiet list of names into a living thread of continuity—especially for children growing up far from where their family began.
- **Built to outlast any app or subscription** — Everything runs 100% inside your browser, with bundled dependencies and zero third-party network calls. No accounts, no paywalls, no cloud uploads: your tree saves as a plain JSON file you can keep on a drive, pass to your kids, and still open decades from now.
- **Start with yourself—or import a spreadsheet** — Begin with your own name (or an elder's) and tap **±** to add relatives one conversation at a time, or fill out the CSV template in Excel, Google Sheets, or Apple Numbers to draw a large tree in seconds.
- **Three flowers with quiet meaning** — Choose golden **Rapeseed** (spring fields, the default), **Plum blossom** (resilience through winter), or **Lotus** (grace from deep roots). Your flower choice stays inside your file.
- **Thoughtful details** — Supports English, nicknames, and multilingual/pinyin search (with generation and parent shown to tell same-name relatives apart), respects `prefers-reduced-motion`, and holds a person's story card back until the flowers finish blooming.

---

## Try it in 10 seconds

Open the [live demo](https://createwithhao.github.io/app-kinship-bloom/classic.html?lang=en) right in your browser:

1. Click **Play demo** to watch the search bar find **Hope Wells**, then **Iris Wells**—the path lights up from **Robin Wells** the moment the second name is confirmed.
2. Search any two names in the Wells family yourself to see where their branches meet.
3. Drag to pan, zoom in to explore, or click any name on the canvas to read their note without interrupting your comparison.

> *The Wells family is fictional—**Wells** calls to mind a shared spring of water, while **Hope** and **Iris** speak to possibility and new growth. Every person in the sample carries a short note on the meaning behind their name.*

---

## Spend twenty minutes with a parent—and start your tree

1. Open [**＋ Create my family tree**](https://createwithhao.github.io/app-kinship-bloom/classic.html?lang=en&start=1) and choose **Start with myself** or **Start with an ancestor**. One name is all it takes—no JSON file or tree title needed.
2. Tap **±** beside any person to add children or one parent with the same surname (**Father** or **Mother**). Once a parent is recorded, another cannot be added. Need to fix a mistake? Use **Delete this node** (with confirmation) to remove only that person and their links while keeping everyone else intact, or click **Continue editing my tree** to add nicknames and short life notes.
3. Click **View tree**, then search and confirm any two people in turn to watch their branches bloom.
4. Pick your flower (**Rapeseed**, **Plum blossom**, or **Lotus**) and click **Download JSON**. Keep that file safely—and pass a copy to your siblings or children whenever new memories or new lives join the tree.

> [!IMPORTANT]
> **Your draft lives only in this browser tab.** Click **Download JSON** before closing, then reopen it with **Open CSV / JSON**. Exploring a sample tree does not overwrite your draft. Files are read in the browser; if you host a tree publicly, publish only data your family is comfortable sharing.

## Start with a spreadsheet

Already have dozens of relatives written down? Skip entering them one by one:

1. Download the [English CSV template](https://createwithhao.github.io/app-kinship-bloom/examples/family-template.en.csv) and open it in **Excel, Google Sheets, or Apple Numbers**.
2. Keep the header row, replace the fictional example rows with one person per row, and link parents by **ID rather than name**—for example, if a parent's ID is `P1`, enter `P1` in each child's `parent_id` so relatives who share a name never get mixed up.
3. Save as **CSV UTF-8**, then click **Open CSV / JSON** in the [app](https://createwithhao.github.io/app-kinship-bloom/classic.html?lang=en) to grow your tree in one step. Your file stays 100% in your browser.

| Column | What to enter |
| --- | --- |
| `id`, `name` | Required. One person per row with a unique ID such as `P1` (letters, digits, underscores, or dashes). Relatives may share a name, never an ID. |
| `parent_id` | One parent's ID from the same sheet (never their name). Leave blank if no parent is recorded; siblings share the same `parent_id`. |
| `parent_role`, `aliases`, `notes` | Optional. When `parent_id` is set, enter `father` or `mother`. Separate aliases with commas; use `notes` for stories or sources. |

Row order does not matter. Missing parent IDs, duplicates, or circular links are reported by line number without overwriting your current tree. Use **Download JSON** to keep any edits or flower choices made in the app (it never modifies your original CSV).

---

## If there are names you don't want forgotten…

- **Give the repo a ⭐ Star** — bookmark it for the next quiet afternoon you spend with your parents or grandparents, and help more families discover a free, private home for their roots.
- **Send it to the memory-keeper in your family** — share the [live app](https://createwithhao.github.io/app-kinship-bloom/classic.html?lang=en) or your exported JSON file with a parent or sibling so they can add the names and stories only they remember.
- **Fork & make it yours** — swap in your family's favorite flower, customize the palette, or keep a private memorial page for the people you love.

---

## For developers & tinkerers

### Run locally

Clone or download this repository and serve `docs/` from the project root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Then open [http://127.0.0.1:8000/classic.html?lang=en](http://127.0.0.1:8000/classic.html?lang=en) (avoid double-clicking `docs/classic.html`, as ES modules require HTTP). No build step, bundler, or API key required.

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
