# 🌼 Kinship Bloom

**Two names. One shared path.** Pick any two people in a family tree: their branches light up from their nearest shared ancestor, then the two names bloom.

[简体中文](README.zh-CN.md) · [Play online](https://createwithhao.github.io/kinship-bloom/?lang=en) · [Create my family tree](https://createwithhao.github.io/kinship-bloom/?lang=en&start=1) · [Chinese demo GIF](assets/demo.zh-CN.gif)

![In the fictional Wells family, green paths start at Robin Wells, then yellow flowers bloom behind Hope Wells and Iris Wells.](assets/demo.gif)

## Try it

Open the [online demo](https://createwithhao.github.io/kinship-bloom/?lang=en), or clone or download this repository and run from its root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

For local use, visit [localhost:8000](http://127.0.0.1:8000/?lang=en) instead of double-clicking `docs/index.html`. Click **Play demo**, or search for **Hope Wells** and then **Iris Wells**. Use the family selector to switch to **吴氏 · 中文**, where you can search for **吴嘉穗 / Wu Jiasui** and **吴悦棠 / Wu Yuetang**. Chinese names also support pinyin initials and aliases. Drag to pan or use the zoom buttons. No build step, account, API key, or server-side storage is needed.

Both families are fictional. **Wells** calls to mind a shared source of water. Hope and Iris suggest possibility and new growth. The Chinese sample includes a short note on the meaning of every name.

## Build your own tree

1. At the top, click **＋ Create my family tree**. Enter the name of your earliest known ancestor; you don't need a JSON file or a tree name to start.
2. Add each person under their **Parent in this tree**. Add aliases or notes if useful. Choose an existing person in the form to correct their details.
3. Click **View tree** and select two names. Search results show generation and parent to help tell people with the same name apart.
4. Choose **Rapeseed** (the default), **Plum blossom**, or **Lotus**, then **Download JSON**. The file keeps both your tree and your flower choice.

Your draft stays in this tab. **Download it before leaving**, then **Open existing JSON** to continue next time. Trying an example does not erase the draft; click **Continue editing my tree** to return. The app does not upload imported files or drafts. **Only deploy data you intend to make public:** files served by a public GitHub Pages site can be downloaded.

### JSON format

The [English sample](docs/examples/family.en.json) and the [Chinese sample](docs/examples/family.json) can also be edited by hand:

```json
{
  "title": "Example family",
  "flower": "rapeseed",
  "root": {
    "id": "root", "name": "Robin Wells",
    "children": [
      { "id": "a", "name": "Hope Wells", "aliases": ["Hope"] },
      { "id": "b", "name": "Iris Wells", "note": "Fictional example." }
    ]
  }
}
```

`id` and `name` are required. IDs are unique; `children`, `aliases`, and `note` are optional. Generations follow parent depth by default. Supply a zero-based integer `generation` to co-locate records of the same generation; it must not be lower than the parent's. The optional `flower` is `rapeseed`, `plum`, or `lotus`; older files default to rapeseed. This is a nested single-parent tree, not a full relationship graph or a GEDCOM importer.

## Deploy and contribute

- **GitHub Pages:** in **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/docs`.
- **Tests:** run `node --test` (Node.js 22 or newer).
- **Code:** [tree parsing, search, and shared-ancestor logic](docs/model.mjs) are separate from the [D3 interface](docs/app.mjs). See [Contributing](CONTRIBUTING.md).

The interface respects reduced motion and keeps the selected person's card out of the animation. Created by **Zhuohao Wu**. [MIT](LICENSE) for the project; [third-party notices](THIRD_PARTY_NOTICES.md) for bundled libraries.
