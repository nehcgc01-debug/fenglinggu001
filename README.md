# 风铃谷

你是山谷里刚刚醒来的守护神。听村民许愿，替他们架桥，或给他们留一张蓝图。

## 开始游戏

[下载 M6.1 单文件试玩版](playtest/windvale-M6.1.html) · [试玩记录和观察清单](docs/PLAYTEST.md)

在 GitHub 文件页点右上角的下载按钮。把保存的 HTML 发给朋友，用电脑浏览器打开即可。

![风铃谷启动画面](docs/img/title-m61.png)

使用 Node.js 22.12+ 或 24，运行 `npm ci` 和 `npm run dev`，访问终端显示的地址。构建请运行 `npm run build`。网站在 `dist/`，单文件版在 `dist-single/windvale.html`，可单独复制到电脑上打开。仓库根目录的 `风铃谷.html` 是保留的旧版本。

故事模式在 1 倍速下约 71 分钟，阅读时间另计。清晨看看“今日风向”，点角色名册或气泡读心愿。想让阿木亲手修桥，可以用“蓝图 → 木桥”点西河断口，再给他托梦建造。想直接修好就用“显化 → 木桥”。沙盒可自由画地形、放生物，在设置里开启免费神力或生存压力。

- 故事模式数字 1 至 7 依次为观察、降雨、催生、显化、蓝图、托梦和风语。沙盒使用原来的 1 至 9。
- 空格暂停或继续，Z 撤销，Esc 退出，H 回村，问号查看帮助。
- 空地拖动平移，滚轮或双指缩放。编辑地形时可按住 Shift 拖动，也可用右键或 WASD 移动。
- 故事和沙盒分别保存。点击有进度的模式会继续游戏。要从头玩，进入对应模式，打开齿轮，选择“新世界”。旧版 v1 存档在同一浏览器来源下继续时自动升级。
- “风的记忆”可查看木桥进度、按人翻阅找回的记忆和重读历日回顾。小屏也可从齿轮菜单进入。

## 验收与内容

[设计](docs/DESIGN.md) · [决定与参数](docs/DECISIONS.md) · [验收记录](docs/REVIEW.md) · [M5 评审](docs/REVIEW-M5.md) · [M6 评审](docs/REVIEW-M6.md) · [M6.1 试玩改进](docs/REVIEW-M6.1.md) · [朋友试玩指南](docs/PLAYTEST.md) · [结局分布](docs/endings-report.md) · [节奏报告](docs/pacing-report.md)

修改故事可从 `src/content/` 的 `characters.js`、`wishes.js`、`storylets.js`、`lines.js` 和 `endings.js` 开始。数值在 `balance.js`。默认完全离线。可选叙事接口的请求格式见 [验收记录](docs/REVIEW.md#api)。
