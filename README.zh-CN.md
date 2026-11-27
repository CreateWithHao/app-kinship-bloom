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

1. 点「＋ 新建我的家谱」，第一步可选「从自己开始」或「从祖辈开始」。填一个名字即可，不用准备 JSON 或填写家谱名称。
2. 点人物节点旁的「±」，可添加或删除上一级（父母）或下一级（子女）。每人最多补录两位父母，再到父母节点往上补祖辈。删除前会二次确认，只删除指定人物及其连线，其他人物保留。「继续编辑我的家谱」可修改姓名、别名和备注。
3. 点「查看家谱」，选两个人看亲缘连线。遇到同名，按搜索结果上的世代和上一级分辨。
4. 在「花型」里选油菜花（默认）、梅花或莲花，再点「下载 JSON」。人物、关系和花型会一起保存。

**草稿只留在当前页面。离开前请下载 JSON，下次用「打开已有 JSON」继续。** 切换演示不会清掉草稿，点「继续编辑我的家谱」可返回。文件不上传，但放进公开仓库或 Pages 的数据可以被下载。

### 手写 JSON

新建家谱用 `people` 数组，人物要有唯一的 `id` 和 `name`，用 `parents` 填最多两个上级人物的 ID；用可选的 `focusId` 标记起始人物。[新版示例](README.md#json-format)中也可选填 `aliases`、`note`、`generation` 和家谱的 `flower`。采用 `root`/`children` 的旧 JSON 仍能导入，如 [中文样例](docs/examples/family.json)和[英文样例](docs/examples/family.en.json)；用「±」修改关系后，下次下载会使用新版结构。不直接导入 GEDCOM。

## 部署与开发

- 在 **Settings → Pages** 选择 **Deploy from a branch**，设置 `main` 分支和 `/docs` 目录。
- 使用 Node.js 22 或以上运行 `node --test`。
- [MIT 许可证](LICENSE) · [第三方许可](THIRD_PARTY_NOTICES.md) · [贡献指南](CONTRIBUTING.md)。

作者：**Zhuohao Wu**。
