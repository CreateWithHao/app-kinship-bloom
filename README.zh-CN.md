# 🌼 亲缘开花 · Kinship Bloom

**两个名字，一条亲缘线。** 依次选择两位人物，连线从最近共同祖先分两路点亮，两端开花后再出现人物卡。

[English](README.md) · [在线演示](https://createwithhao.github.io/kinship-bloom/?lang=zh) · [新建我的家谱](https://createwithhao.github.io/kinship-bloom/?lang=zh&start=1) · [英文演示 GIF](assets/demo.gif)

![虚构吴氏家谱：从吴润宁出发，沿两条绿线点亮，吴嘉穗和吴悦棠的名字背后开出油菜花。](assets/demo.zh-CN.gif)

## 本地试用

下载仓库，在根目录运行：

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

打开 [localhost:8000](http://127.0.0.1:8000/?lang=zh)，不要双击 `docs/index.html`。点「播放演示」，或先搜「吴嘉穗」、再搜「吴悦棠」。支持汉字、全拼、首字母和别名。也可切换到 Wells 英文样例，搜索 **Hope Wells** 和 **Iris Wells**。无需构建、后端、账号或 API 密钥。

两套人物均为虚构。嘉穗寓意勤耕有获，悦棠寓意欣悦温厚、生机常新；每个中文名字的寓意都写在人物备注中。英文姓 **Wells** 借水井和泉源的意象呼应「同源」。

## 录入自己的家谱

1. 点页面最上方的「＋ 新建我的家谱」，先填你知道的最早一位祖辈。不用准备 JSON，家谱名称也可以先不填。
2. 添加人物时，先选「谱中的上一级」，再填姓名。可选填别名和备注，也可选已有的人修改资料。
3. 点「查看家谱」，选两个人看亲缘连线。遇到同名，按搜索结果上的世代和上一级分辨。
4. 在「花型」里选油菜花（默认）、梅花或莲花，再点「下载 JSON」。人物、关系和花型会一起保存。

**草稿只留在当前页面。离开前请下载 JSON，下次用「打开已有 JSON」继续。** 切换演示不会清掉草稿，点「继续编辑我的家谱」可返回。文件不上传，但放进公开仓库或 Pages 的数据可以被下载。

### 手写 JSON

格式参见 [中文样例](docs/examples/family.json)或[英文样例](docs/examples/family.en.json)。每个人需要唯一的 `id` 和 `name`，可加 `children`、`aliases` 和 `note`。世代默认按嵌套深度排列，也可用非负整数 `generation` 指定，不能小于上一级。可选 `flower` 值为 `rapeseed`、`plum`、`lotus`；旧文件没有此字段时使用油菜花。首版支持单上一级树结构，不是全关系图，也不直接导入 GEDCOM。

## 部署与开发

- 在 **Settings → Pages** 选择 **Deploy from a branch**，设置 `main` 分支和 `/docs` 目录。
- 使用 Node.js 22 或以上运行 `node --test`。
- [MIT 许可证](LICENSE) · [第三方许可](THIRD_PARTY_NOTICES.md) · [贡献指南](CONTRIBUTING.md)。

作者：**Zhuohao Wu**。
