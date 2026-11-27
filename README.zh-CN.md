# 🌼 亲缘开花 · Kinship Bloom

**两个名字，一条亲缘线。** 依次搜索并选中两位人物，连线从最近共同祖先分两路点亮，两端开花后再出现人物卡。

[English](README.md) · [在线演示](https://createwithhao.github.io/kinship-bloom/?lang=zh) · [新建我的家谱](https://createwithhao.github.io/kinship-bloom/?lang=zh&start=1) · [英文演示 GIF](assets/demo.gif)

![虚构吴氏家谱：从吴润宁出发，沿两条绿线点亮，吴嘉穗和吴悦棠的名字背后开出油菜花。](assets/demo.zh-CN.gif)

## 本地试用

下载仓库，在根目录运行：

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

打开 [localhost:8000](http://127.0.0.1:8000/?lang=zh)，不要双击 `docs/index.html`。点「播放演示」，看搜索框依次查找、选中「吴嘉穗」和「吴悦棠」；第二条结果确认后才开始连线。你也可以手动搜索这两个名字。支持汉字、全拼、首字母和别名。也可切换到 Wells 英文样例，搜索 **Hope Wells** 和 **Iris Wells**。无需构建、后端、账号或 API 密钥。

两套人物均为虚构。嘉穗寓意勤耕有获，悦棠寓意欣悦温厚、生机常新；每个中文名字的寓意都写在人物备注中。英文姓 **Wells** 借水井和泉源的意象呼应「同源」。

## 录入自己的家谱

1. 点「＋ 新建我的家谱」，第一步可选「从自己开始」或「从祖辈开始」。填一个名字即可，不用准备 JSON 或填写家谱名称。
2. 点人物节点旁的「±」，可添加多位子女，或补录一位同姓的上级（在父亲和母亲中选一位）。同一人物已有上级时，不能再添加。也可以点「删除当前节点」，或选择删除某位上级、下级；确认后只删除指定人物及其连线，其他人物保留。「继续编辑我的家谱」可修改姓名、别名和备注。
3. 点「查看家谱」，先搜索并选中第一人，再搜索并选中第二人。亲缘连线只比较连续确认的两条搜索结果；点击树图姓名只查看资料。同名时可按搜索结果上的世代和上一级分辨。
4. 在「花型」里选油菜花（默认）、梅花或莲花，再点「下载 JSON」。人物、关系和花型会一起保存。

**草稿只留在当前页面。离开前请下载 JSON，下次用「打开已有 JSON」继续。** 切换演示不会清掉草稿，点「继续编辑我的家谱」可返回。文件不上传，但放进公开仓库或 Pages 的数据可以被下载。

### 手写 JSON

新建家谱用 `people` 数组，人物要有唯一的 `id` 和 `name`，用 `parents` 填一位上级人物的 ID，可用 `parentRole` 标记 `father`（父亲）或 `mother`（母亲）。可用 `focusId` 标记起始人物，完整格式见[示例](README.md#json-format)。旧 JSON 仍能导入，已有多个上级的记录保留但不能继续添加。使用「±」修改 `root`/`children` 旧结构的关系后，下次下载会使用新版结构。不直接导入 GEDCOM。

## 部署与开发

- 在 **Settings → Pages** 选择 **Deploy from a branch**，设置 `main` 分支和 `/docs` 目录。
- 使用 Node.js 22 或以上运行 `node --test`。
- [MIT 许可证](LICENSE) · [第三方许可](THIRD_PARTY_NOTICES.md) · [贡献指南](CONTRIBUTING.md)。

作者：**Zhuohao Wu**。
