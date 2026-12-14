# 风铃谷

你是山谷里刚刚醒来的守护神。听村民许愿，替他们架桥，或等他们自己落下最后一锤。

## 开始游戏

使用 Node.js 22.12+ 或 24，运行 `npm ci` 和 `npm run dev`，访问终端显示的地址。构建请运行 `npm run build`。网站在 `dist/`，单文件版在 `dist-single/windvale.html`，可单独复制到电脑上打开。仓库根目录的 `风铃谷.html` 是保留的旧版本。

故事模式里，点左上方的铃查看心愿和记忆。点村名打开居民名册，选中阿木，再点“建造”，给他时间去收集木石。也可以选“地形 → 木桥”，点西河的断桥。想听音乐，请在设置里打开声音。沙盒模式可以在设置里开启免费神力或生存压力。

- 空格暂停或继续，数字 1 至 9 切换工具，Z 撤销，Esc 退出，H 回村，问号查看帮助。
- 空地拖动平移，滚轮或双指缩放。编辑地形时可按住 Shift 拖动，也可用右键或 WASD 移动。
- 档案留在当前浏览器和当前来源下。旧版 v1 存档选择“继续游戏”时自动升级。开始另一个世界前可手动存档。

## 验收与内容

[设计](docs/DESIGN.md) · [决定与参数](docs/DECISIONS.md) · [验收记录](docs/REVIEW.md) · [200 局分布](docs/endings-report.md)

修改故事可从 `src/content/` 的 `characters.js`、`wishes.js`、`storylets.js`、`lines.js` 和 `endings.js` 开始。数值在 `balance.js`。默认完全离线。可选叙事接口的请求格式见 [验收记录](docs/REVIEW.md#api)。
