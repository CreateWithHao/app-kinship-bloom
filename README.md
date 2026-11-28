# 🌼 Kinship Bloom

**Two names. One shared path.** Search for two people in a family tree—their branches light up from their nearest shared ancestor, and two flowers bloom behind their names.

Built for family reunions, genealogy drafts, and the classic question *"how are the two of us actually related?"*—all inside one browser tab, with zero uploads.

[简体中文](README.zh-CN.md) · [**Live Demo**](https://createwithhao.github.io/kinship-bloom/?lang=en) · [**Create Your Tree**](https://createwithhao.github.io/kinship-bloom/?lang=en&start=1) · [Chinese Demo GIF](assets/demo.zh-CN.gif)

![In the fictional Wells family, green paths start at Robin Wells, then yellow flowers bloom behind Hope Wells and Iris Wells.](assets/demo.gif)

## Highlights

- **Visual kinship trace** — Search and select any two people in turn to animate their shortest path from the nearest shared ancestor, with flowers blooming at both ends.
- **Start with yourself—no code required** — Begin with your own name (or an earliest ancestor), tap **±** beside any node to add children, a parent, or remove a node, and save your tree as a plain JSON file.
- **Private by design** — Runs 100% locally in your browser with bundled dependencies (D3 and pinyin-pro). No account, no backend, no uploads, and no third-party network requests.
- **Bilingual & Pinyin search** — Search by English name, Chinese characters, full pinyin (with or without tone marks), pinyin initials (e.g. `wyt`), or aliases. Results show generation and parent to distinguish people with the same name.
- **Thoughtful details** — Switch between **Rapeseed** (default), **Plum blossom**, and **Lotus**. Respects `prefers-reduced-motion` and keeps the selected person's card out of the animation until the bloom settles.

## Try it online

Open the [live demo](https://createwithhao.github.io/kinship-bloom/?lang=en) in your browser—no build step, account, or API key needed:

1. Click **Play demo** to watch the search box find and select **Hope Wells**, then **Iris Wells** (the animation begins as soon as the second search result is confirmed).
2. Try searching the same names yourself, or switch the family selector to **吴氏 · 中文** to test Chinese and pinyin search (**吴嘉穗 / Wu Jiasui** and **吴悦棠 / Wu Yuetang**, or simply type `wyt`).
3. Drag to pan, use the zoom buttons to explore, or click any name on the diagram to read their details without resetting your search comparison.

> Both bundled families are fictional. **Wells** evokes a shared source of water, while Hope and Iris suggest possibility and new growth. In the Chinese sample, every person's note explains the meaning behind their name.

## Build your own family tree

1. Click **＋ Create my family tree** at the top of the page, choose **Start with myself** or **Start with an ancestor**, and enter one name. No JSON file or tree title is required.
2. Tap **±** beside any name to add children or one parent with the same surname (**Father** or **Mother**). Once a parent is recorded, another cannot be added. Use **Delete this node** (or delete a listed relative) with confirmation to remove only that person and their links while keeping everyone else. Use **Continue editing my tree** to update names, aliases, or notes.
3. Click **View tree**, then search for and select two people in turn. Only confirmed search results trigger the kinship path; clicking a name in the diagram simply opens their details.
4. Choose **Rapeseed** (default), **Plum blossom**, or **Lotus**, then click **Download JSON** to save both your tree and your flower choice.

> [!IMPORTANT]
> **Your draft lives only in the current browser tab.** Download the JSON before leaving, and use **Open existing JSON** next time to continue. Switching to a demo family will not erase your draft—click **Continue editing my tree** to return. Imported files are never uploaded; if you self-host on public GitHub Pages, only publish data you intend to make public.

## JSON format

New trees use a `people` array. Each person needs a unique `id` and `name`, can list one ID in `parents`, and may include an optional `parentRole` (`father` or `mother`). An optional `focusId` marks the starting person:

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

- **Optional fields:** `aliases`, `note`, and a zero-based `generation` on each person; `flower` accepts `rapeseed`, `plum`, or `lotus` (defaults to `rapeseed`).
- **Legacy compatibility:** older nested `root`/`children` JSON files—including the [English sample](docs/examples/family.en.json) and [Chinese sample](docs/examples/family.json)—continue to open cleanly. Editing relationships with **±** on a legacy tree upgrades its next download to the `people` format; existing parents in older files are preserved without allowing further parents to be added.
- **Scope:** lightweight local JSON format; not a GEDCOM importer.

## Run locally & deploy

Clone or download this repository, then serve `docs/` from the project root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [http://127.0.0.1:8000/?lang=en](http://127.0.0.1:8000/?lang=en) in your browser (avoid double-clicking `docs/index.html`, as ES modules require HTTP).

- **GitHub Pages:** go to **Settings → Pages**, choose **Deploy from a branch**, and select `main` with `/docs`.
- **Tests:** run `node --test` (requires Node.js 22+).
- **Architecture:** [tree parsing, search, and shared-ancestor logic](docs/model.mjs) are kept separate from the [D3/SVG interface](docs/app.mjs). See [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR.

---

Created by **[Zhuohao Wu](https://createwithhao.com)** ([@CreateWithHao](https://github.com/CreateWithHao)) · [MIT License](LICENSE) · [Third-party Notices](THIRD_PARTY_NOTICES.md)
