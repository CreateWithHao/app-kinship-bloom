# 🌼 Kinship Bloom

**Two names. One shared path.** Search for two people in turn: their branches light up from their nearest shared ancestor, then the two names bloom.

[简体中文](README.zh-CN.md) · [Play online](https://createwithhao.github.io/kinship-bloom/?lang=en) · [Create my family tree](https://createwithhao.github.io/kinship-bloom/?lang=en&start=1) · [Chinese demo GIF](assets/demo.zh-CN.gif)

![In the fictional Wells family, green paths start at Robin Wells, then yellow flowers bloom behind Hope Wells and Iris Wells.](assets/demo.gif)

## Try it

Open the [online demo](https://createwithhao.github.io/kinship-bloom/?lang=en), or clone or download this repository and run from its root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

For local use, visit [localhost:8000](http://127.0.0.1:8000/?lang=en) instead of double-clicking `docs/index.html`. Click **Play demo** to watch the search box find and select **Hope Wells**, then **Iris Wells**. The animation starts only after the second result is selected. To try it yourself, search the same names. Use the family selector to switch to **吴氏 · 中文**, where you can search for **吴嘉穗 / Wu Jiasui** and **吴悦棠 / Wu Yuetang**. Chinese names also support pinyin initials and aliases. Drag to pan or use the zoom buttons. No build step, account, API key, or server-side storage is needed.

Both families are fictional. **Wells** calls to mind a shared source of water. Hope and Iris suggest possibility and new growth. The Chinese sample includes a short note on the meaning of every name.

## Build your own tree

1. At the top, click **＋ Create my family tree** and choose **Start with myself** or **Start with an ancestor**. Enter one name. No file or tree title is required.
2. Use **±** beside any name to add children or one parent with the same surname, either the father or the mother. Once a parent is recorded, another cannot be added. To remove the selected person, use **Delete this node**; you can also delete a listed relative. Deletion requires confirmation and leaves everyone else in the tree. To update someone's details, use **Continue editing my tree**.
3. Click **View tree**, then search for and select one person, followed by another. Only confirmed search results count toward the connection; clicking a name in the diagram just opens that person's details. Search results show generation and parent to distinguish people with the same name.
4. Choose **Rapeseed** (the default), **Plum blossom**, or **Lotus**, then **Download JSON**. The file keeps both your tree and your flower choice.

Your draft stays in this tab. **Download it before leaving**, then **Open existing JSON** to continue next time. Trying an example does not erase the draft; click **Continue editing my tree** to return. The app does not upload imported files or drafts. **Only deploy data you intend to make public:** files served by a public GitHub Pages site can be downloaded.

### JSON format

New trees use a `people` array. Each person needs a unique `id` and a `name`, and can list one ID in `parents`, with an optional `parentRole` of `father` or `mother`. The optional `focusId` is the starting person:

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

`aliases`, `note`, and a zero-based `generation` are optional on each person. `flower` may be `rapeseed`, `plum`, or `lotus`. Older `root`/`children` JSON files, including the [English sample](docs/examples/family.en.json) and the [Chinese sample](docs/examples/family.json), still open. Using **±** on a legacy tree upgrades its next download to the `people` format. Parents already present in an older file are preserved; no further parents can be added to that person. This is not a GEDCOM importer.

## Deploy and contribute

- **GitHub Pages:** in **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/docs`.
- **Tests:** run `node --test` (Node.js 22 or newer).
- **Code:** [tree parsing, search, and shared-ancestor logic](docs/model.mjs) are separate from the [D3 interface](docs/app.mjs). See [Contributing](CONTRIBUTING.md).

The interface respects reduced motion and keeps the selected person's card out of the animation. Created by **Zhuohao Wu**. [MIT](LICENSE) for the project; [third-party notices](THIRD_PARTY_NOTICES.md) for bundled libraries.
