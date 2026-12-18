# 王者万象棋 · 知识库

> 这是本站的长期知识底稿：记录《王者万象棋》的赛季状态、版本、数据源、玩法口径、自动化流程和更新历史。
> **每次自动/手动更新前先读本文件；每次数据或版本变化后必须同步更新本文件。**
> 机器可读的赛季表格由 `tests/knowledge.test.ts` 校验，数据不一致时测试会失败。

## 基本信息

| 项 | 当前值 |
| --- | --- |
| 站点 | <https://wanxiangqi-compendium.netlify.app> |
| 仓库 | <https://github.com/e69d8e/wanxiangqi-compendium> |
| 文档更新时间 | 2026-12-18 |
| 默认赛季 | S2 正式服 |
| 当前版本 | v2.1.1 |
| 版本日期 | 2026-12-17 |
| 数据核验日 | 2026-12-18 |
| 结构化条目 | 643 条（当前 643） |
| 自动化节奏 | 每周六 10:00（Asia/Shanghai） |

站点的定位是「可检索、可追溯的正式服资料库」，不是攻略站，也不是体验服情报站。所有条目保留来源、版本状态和核验标记；公告修订优先于滞后的静态卡面。

## 当前赛季状态

<!-- AUTO:SEASONS:START -->
| 赛季 | 状态 | 版本 | 版本日期 | 核验日期 | 总 / 当前 | 英雄 | 棋手 | 天赋 | 装备 | 效果牌 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | 归档 | v1.12.1 | 2026-11-25 | 2026-11-28 | 603 / 581 | 86 / 86 | 21 / 21 | 300 / 299 | 95 / 77 | 101 / 98 |
| S2 | 正式服 | v2.1.1 | 2026-12-17 | 2026-12-18 | 643 / 643 | 98 / 98 | 22 / 22 | 295 / 295 | 110 / 110 | 118 / 118 |
<!-- AUTO:SEASONS:END -->

表格口径：

- 「总」包含历史与补充收录；「当前」只统计 `versionStatus !== "historical_pending"` 的条目。
- 分类顺序固定为英雄、棋手、天赋、装备、效果牌，对应数据文件 `heroes/players/talents/equipment/effects.json`。
- 新赛季必须单独一行；旧赛季不得被新赛季覆盖。
- 「正式服」= 当前赛季（`status: live`），默认赛季由它决定；「归档」= 已结束赛季，数据只读保留、不再更新版本。S1 自 2026-12-10 S2 上线起归档。

## 最新正式服公告

- 版本：**v2.1.1**
- 公告：`18978933`，12月17日不停机更新公告（2026-12-16 19:28 发布；12-17 06:00–08:00 不停机更新，全服）
- 详情：<https://wxq.qq.com/cp/a20260707sfgw/newsdetail.html?newsid=18978933&tab=2>
- 内容：加时赛Ⅱ阶段英雄攻速 +20% 不变，生命恢复由降低 75% 调整为降低 85%；调整嬴律「最高决策者」「至高决策」「至高之主」，并小幅降低香香激光模式伤害倍率；女娲 100 级技能的纯净能量伤害由 150+200% 法术攻击力调整为 100+250%；桑启基础技能的伤害与治疗由 100+50% 法术攻击力调整为 40+50%。
- 数据快照：S2 数据集 `s2-live-20261210` 取自客户端 2.0.1.2（2026-12-10），早于本次更新；上述调整只写入公告层，未覆盖条目卡面。本次数据差异仅为 10 件装备新增 `cardThumbnail` 字段。
- S2 赛季公告（本站 S2 数据的版本依据）：
  - `18966664`，S2赛季《一念·神魔》版本更新公告（2026-12-08 16:55 发布，版本 v2.0.1；12-09 23:40 – 12-10 07:00 停机更新，全服）：新阵营【建木】、新棋手【太乙】、22 张英雄卡、20 个天赋、11 件建木装备、22 张效果牌；本赛季禁用 9 张英雄卡；王者段位改为 7 阶；并调整加时赛、备战时间、受击回蓝、减速叠加、近战判定与装备标签规则（要点见下文「S2 版本规则调整」）。
  - `18969232`，S2赛季《一念·神魔》更新指引及FAQ（2026-12-09 10:14 发布）：卡牌全额转移入口、幻形法器佩戴范围、未达星耀但匹配到星耀及以上玩家时可使用建木并禁用两个阵营等答疑。
- 2026-12-18 核对的正式服公告链为：v2.1.1（`18978933`）、v2.0.4（`18972932`，2026-12-11 16:00 发布）、v2.0.3（`18971608`）、S2 FAQ（`18969232`）、S2 赛季公告（`18966664`）。v2.0.4 下调棋手 1、2 级时商店效果牌概率，并将钻石狂潮大师场暂时改为每日 18:00–24:00；体验服公告不纳入本站。没有单独的 v2.0.2 正式服公告。
- S1 末版 v1.12.1（`18960194`，2026-11-25）：修复天赋【帝临】中错误地将「双防」描述为「双抗」的问题；S1 赛季冲刺特权持续至 2026-12-09。更早的 S1 公告修订（v1.11.1 / v1.10.2 / v1.10.1 / v1.9.1 / v1.9.4）见 `DATA_NOTES.md` 与 `VERIFICATION.md`。

公告只按原文明确写出的「调整后」文本覆盖卡面。找不到明确原文时保留原卡面并记录 pending，不猜、不补写。

## 玩法速览

以下是站点机制页采用的基础口径（来自官方新手指引，2026-11-28 实机复核），详细文本与来源见 `src/data/mechanics.ts`；S2 的版本规则调整见下一小节：

- 对局为 6 名棋手参与，初始生命值 60。
- 天赋三选一，6 名玩家同级获得的天赋品阶相同，白银段位起每局有 1 次天赋刷新；棋手有 6 级专属能力。
- 英雄等级范围为 1–999，升级消耗能量。
- 购牌、出售、合成、刷新与竞拍围绕能量运转；能量可累积；竞拍等待期间地面随机掉落互动道具、1 点能量或 1–2 阶英雄牌。
- 升级能量阶梯为 7 / 13 / 17 / 23 / 27（社区汇总，待端内复核）。
- 官网卡牌筛选列出的 12 个官方关键词为：登场、夺取、牺牲、整备、开团、闪现、复生、退场、凯旋、败阵、图腾、合成；另补充常见相关机制术语（完美复生、觉醒、临时等级、永久等级、阿科米亚核心、转瞬、古币）。

机制页的「升级能量」明确标注为社区数据，不能当作官方公告结论。

### S2 版本规则调整

来源：S2 赛季公告 `18966664`（v2.0.1，2026-12-08）；下列为公告原文口径，未逐条端内复核。

- **加时赛**：回合 4 及之后的回合，正赛对战时长固定为 20 秒（原为回合 8 及之后 35 秒）；加时赛Ⅰ阶段固定 15 秒、战斗逐渐加速（纯播放速度加速，不影响任何属性计算）；加时赛Ⅱ阶段固定在最大倍速并获得 20% 攻速加成，治疗效果在 v2.0.1 中降低 75%，v2.1.1 进一步调整为降低 85%。
- **备战时间**：回合 1–3 为 30 秒，回合 4 为 45 秒，回合 5 为 50 秒，回合 6–7 为 55 秒，回合 8–11 为 70 秒，回合 12 为 85 秒，回合 13 为 80 秒，回合 14–17 为 75 秒，回合 18 及之后固定为 65 秒。
- **受击回复法力**：新增「英雄在 0.5 秒内最多获得 15 点受击回复法力值」的限制，并对应调整了最大法力值高于 50 的英雄的技能强度。
- **攻速阈值**：修复了攻速按照不同阈值生效、导致攻速提升时实际没有收益的问题。
- **减速叠加**：减速的效果叠加方式由加法计算改为乘法计算。
- **英雄基础数值**：降低了部分英雄 100 级以上时的物理或法术攻击力、生命值成长，提高了坦克的法术防御力成长。
- **远程/近战判定**：现在初始攻击距离不超过 2 格的英雄会被视作近战。
- **装备标签体系**：统一装备标签维度为基础、普通、特殊；同名装备只可穿戴一件，可多穿的装备新增【叠穿】标签；分身只复制本体英雄属性，不再继承非装备类的特性，也不继承复活类装备效果。
- **王者段位**：由原有的「最强王者—万象王者」晋级方式调整为 7 阶王者段位，并移除万象王者的晋升：最强王者 0–999、非凡王者 1000–1999、无双王者 2000–2999、绝世王者 3000–3999、至圣王者 4000–4999、荣耀王者 5000–9999、传奇王者 10000 及以上；首次达到荣耀王者新增荣耀印记。
- **排位每日首胜**：参与万象大赛排位赛时，每日首次取得前三名时段位分额外 +10 分（v2.0.3 超级周末特权活动期间为 20 分）。
- **自定义房间禁用**：「禁用阵营」新增建木选项；自主禁用时需要选择禁用两个不同的阵营；「随机禁用」将在开局随机选择两个阵营禁用。

## 赛季与数据源

### S1（已归档，2026-12-10 起）

- `datasetId`：`s1-live`
- 数据方式：legacy（源站没有 S1 的 dataset manifest）
- 腾讯官网原生图鉴接口（2026-11-28 通过 `ego-browser` 实机核对）：
  - 英雄（85）：`https://game.gtimg.cn/images/amside/ide_timer/589094_oscard_new_1.js`
  - 效果牌（98）：`https://game.gtimg.cn/images/amside/ide_timer/589094_oscard_new_2.js`
  - 装备（77）：`https://game.gtimg.cn/images/amside/ide_timer/589094_oscard_new_4.js`
  - 天赋（292）：`https://game.gtimg.cn/images/amside/ide_timer/589094_oscard_new_8.js`
  - 棋手与技能（21）：`https://game.gtimg.cn/images/amside/ide_timer/589094_oscard_new_16.js`
  - 棋手 CMS 档案（21）：`https://vasd-cms.qq.com/cms/osgamewsq/prod/api/v1/osgamewsqwsq_info_article_3019.json`
- 知识站图鉴目录：
  - <https://wzwxq.com/explorer-catalogs/hero.json>
  - <https://wzwxq.com/explorer-catalogs/equipment.json>
  - <https://wzwxq.com/explorer-catalogs/talent.json>
  - <https://wzwxq.com/explorer-catalogs/effect.json>
- 棋手：知识站 `assets.wanxiangqiwiki.com/assets/site-*.js` 引用的 `chessplayerFacts-*.js`
- 公告接口：`https://apps.game.qq.com/cmc/cross`（`serviceId=389`、`chanid=7061`，签名密钥只保存在脚本/环境侧，不写入文档或仓库）
- 公告详情：<https://wxq.qq.com/cp/a20260707sfgw/newsdetail.html?newsid=&lt;id&gt;&tab=2>
- 原始资料：`.research/seasons/s1/explorer-catalogs/`、`.research/seasons/s1/players.json`、`.research/seasons/s1/players-wufeng.json`
- 构建产物：`src/data/seasons/s1/*.json`
- 图片：`public/images/s1/<kind>/<id>.webp`

### S2（当前正式服）

- `datasetId`：`s2-live-20261210`（`environment=live`；manifest 记录 `patchId` 2.0.1.2、`observedAt` 2026-12-10T16:24:18+08:00、`announcementIds` 18966664 / 18969232）
- 清单：<https://wzwxq.com/datasets/s2-live-20261210/manifest.json>（资源带 sha256，`sync-live` 下载时逐个校验）
- 数据方式：dataset manifest（`npm run sync:live` 自动发现，`npm run sync:live:write` 写入配置）
- 知识站图鉴目录（98 / 110 / 295 / 118）：
  - <https://wzwxq.com/datasets/s2-live-20261210/explorer-catalogs/hero.json>
  - <https://wzwxq.com/datasets/s2-live-20261210/explorer-catalogs/equipment.json>
  - <https://wzwxq.com/datasets/s2-live-20261210/explorer-catalogs/talent.json>
  - <https://wzwxq.com/datasets/s2-live-20261210/explorer-catalogs/effect.json>
- 棋手：<https://wzwxq.com/datasets/s2-live-20261210/players.json>（22 名；`avatar` 为 112×112 头像、`portrait` 为 900×900 透明方图，字段是来源站根相对路径，卡片主图取 `portrait`）
- 图片：`https://wzwxq.com/datasets/s2-live-20261210/media/<sha256>.webp` → `public/images/s2/<kind>/<id>.webp`
- 原始资料：`.research/seasons/s2/manifest.json`、`.research/seasons/s2/explorer-catalogs/`、`.research/seasons/s2/players.json`
- 构建产物：`src/data/seasons/s2/*.json`
- 公告依据：`18966664`（S2 赛季公告，v2.0.1）、`18969232`（更新指引及 FAQ）、`18971608`（v2.0.3）、`18972932`（v2.0.4）、`18978933`（v2.1.1）。本站尚未对 S2 建立公告覆盖层（`announcementOverrides: false`），公告里的数值调整没有逐条写回卡面；manifest 中的 `mechanics.json`（73 条机制）暂未接入机制页。
- 图片状态：2026-12-18 复核 S2 的 643 张主图全部已存在，本轮新增 0、失败 0。85 张横幅式效果牌在方图框中会裁切左右画面，属于已知的展示取舍，不是缺图。

### 后续正式赛季（S3…）

- 只接受 `environment=live` 的正式服 dataset。
- 清单地址：`https://wzwxq.com/datasets/<datasetId>/manifest.json`
- 资源由 manifest 的 `resources` 给出，并带 sha256；必须校验后写入 `.research/seasons/<id>/`。
- 体验服 / `environment=test` 的数据集（如 `s2-test-*`）永远不进入正式页面，也不写入 `seasons.config.json`。
- 新赛季由 `npm run sync:live:write` 自动加入配置，之后必须补齐该赛季的 `meta.latestPatch`、文案、图片与验证。

## 仓库结构

```text
seasons.config.json                 赛季清单与元数据
.research/seasons/<id>/              原始资料（gitignore）
src/data/seasons/<id>/*.json         构建后的赛季数据（tracked）
src/data/loader.ts                   按赛季动态加载与轻量 meta 入口
src/styles/                          按 @layer 拆分的模块化现代 CSS
public/images/<id>/<kind>/*.webp     赛季隔离图片（tracked）
src/components/                      页面、原生 <dialog> 抽屉/搜索与赛季切换器
scripts/                             build-data / download-images / validate-data / sync-live / check-netlify
docs/AUTOMATION.md                   每周自动更新流程
DATA_NOTES.md                        字段、证据层与公告覆盖细节
VERIFICATION.md                      公告逐条比对、官网接口核对与未决项
```

## 自动化

- DSH 定时任务：每周六 10:00（Asia/Shanghai），每次新建会话。
- 任务第一步读取 `docs/AUTOMATION.md` 与本文件，然后执行：
  1. `npm run sync:live`：发现正式赛季，抓目录/棋手/公告并对比。
  2. 有变化时 `npm run sync:live:write`、`npm run build:data`、`npm run images`。
  3. 阅读公告原文，更新对应赛季的 `meta.latestPatch` / `currentPatch` / `verifiedAt`。
  4. 同步本文件、`seasons.config.json`、README/index.html 与测试中的硬编码口径。
  5. `npm run verify`，全部通过后提交并 push。
  6. 等 GitHub Actions 成功，再用 `npm run check:netlify -- --wait 300` 验证线上资源哈希。
- 没有数据变化时不产生空提交；只做线上构建校验。
- 失败时不推送、不伪造线上结果；下一次周六重新检查。

## 更新约定

1. **先读后更**：更新前先读本文件，确认当前默认赛季、基线版本、数据边界和上次核验日期。
2. **按赛季隔离**：新内容进入对应赛季目录；不得把 S2/体验服文本写进 S1。
3. **先公告后卡面**：只有公告明确「调整后」才覆盖；无明确原文保留 pending。
4. **同步本文件**：任何赛季的数量、版本、核验日、公告、数据源或流程变化，都必须更新上面的状态表、最新公告、数据源和变更记录。
5. **测试兜底**：`tests/knowledge.test.ts` 会校验状态表与 `src/data/seasons/*/meta.json` 是否一致；数据变了而本文件没改，`npm test` 会失败。
6. **变更记录只追加**：每次实质性更新追加一条，写清日期、赛季、版本、变化与提交号（如有）。

## 变更记录

### 2026-12-18

- **S2 数据同步与版本推进**：`npm run sync:live:write` 重新校验并同步正式服数据集，条目总数仍为 643（98 / 22 / 295 / 110 / 118）；10 件装备只新增 `cardThumbnail` 字段，名称、效果和数量不变。`currentPatch` 更新至 **v2.1.1**（公告 `18978933`，2026-12-17 更新），核验日 **2026-12-18**，v2.0.4 公告 `18972932` 补入记录。
- **公告边界**：加时赛Ⅱ、嬴律、香香、女娲和桑启的调整写入 `meta.latestPatch`；数据集快照仍为客户端 2.0.1.2（2026-12-10），公告调整不直接覆盖条目卡面。
- **图片**：`npm run images -- --season=s2` 复核 643 / 643 张主图可用，本轮新下载 0、失败 0。

### 2026-12-11

- **S2《一念·神魔》上线，默认赛季切换到 S2**：通过 `npm run sync:live:write` 发现并写入正式服数据集 `s2-live-20261210`（英雄 98 / 棋手 22 / 天赋 295 / 装备 110 / 效果牌 118，共 643 条），`npm run build:data` 生成 `src/data/seasons/s2/*.json`；默认赛季由 S1 改为 S2，S1 标记为归档（`status: archive`），其数据与图片保持只读。
- **版本推进**：S2 `currentPatch` 更新至 **v2.0.3**（`newsid=18971608`，2026-12-11 06:00–08:00 不停机更新），核验日 **2026-12-11**；公告要点写入 `meta.latestPatch`，并注明数据集快照（客户端 2.0.1.2，2026-12-10）早于 v2.0.3。
- **公告核对**：逐条核对 S2 赛季公告（`18966664`，v2.0.1）、更新指引及 FAQ（`18969232`）与 v2.0.3（`18971608`）；确认 22 张新英雄、8 件改名装备、18 个删除天赋在数据集中的落地情况；官方公告接口最新 20 条中没有单独的 v2.0.2 正式服公告。S2 规则调整要点已整理进「玩法速览」。
- **前端适配**：棋手主图改用 S2 的 900×900 `portrait`（`avatar` 仅 112×112）；详情抽屉新增「能量」段（初始能量 / 能量上限），方图棋手改为 contain 展示；`CatalogItem` 增加 `energy` 字段；首页阵营文案新增建木。
- **测试**：`tests/data.test.ts` 改为按赛季断言并新增 S2 内容断言；`tests/router.test.ts` 改用 `getSeason('s1')`；`tests/knowledge.test.ts` 状态表新增 S2 行。
- **图片**：S2 图片 643 张中已下载 367 张（英雄 98、装备 110、天赋 159），棋手 22 与效果牌 118 因来源站 403 限流待补，见 `VERIFICATION.md` 未决项。

### 2026-11-28

- **官网全量实机核对与版本推进**：通过 `ego-browser` 直接核对 `wxq.qq.com` 公告页、`a202609xszy` 新手指引及 5 套腾讯官网原生图鉴接口（`589094_oscard_new_{1,2,4,8,16}.js`）；正式服 S1 版本更新至 **v1.12.1**（2026-11-25，`newsid=18960194`），核验日更新至 **2026-11-28**。
- **数据精细修正**：补全乔汐「潮汐的交响」（`92210`）官网原件括号说明`（优先随机温柔呼唤的英雄）`；确认孙膑「时空爆弹」在腾讯官网原件亦为 `100+100%` 并更新 caveat 说明；机制页补充 2 条官方新手指引规则（同级天赋品阶与白银刷新、竞拍等待地面掉落）；记录官网 `heroCards` 85 名（不含镜像中的王维 `#1381`）等比对差异至 `VERIFICATION.md`。
- **现代 Web 全面重构**：按 `modern-web-guidance` 重构前端架构——拆分 6 层 CSS `@layer`、全面改用 `rem` 与 WCAG 2.2 AA/AAA 对比度令牌、将搜索/详情/移动端导航与移动端筛选全部迁移至原生 `<dialog>` + `showModal()` + `closedby="any"` 及跨浏览器回退、补齐 IME 安全回车、`<search>` / 语义 `<table>` / stretched-link 卡片、View Transitions 焦点路由、滚动与历史栈修复、以及按赛季与路由拆包（首屏入口 JS 由 1,792 kB 降至 260 kB）。

### 2026-11-26

- 新建本知识库，作为每周更新前的固定上下文。
- 记录 S1 v1.11.1 基线、603 / 581 计数、正式服公告与数据源。
- 增加机器校验：赛季状态表必须与构建后的 meta 一致。

### 2026-11-23

- 站点完成多赛季改造：`seasons.config.json`、`src/data/seasons/<id>/`、`public/images/<id>/`、顶栏切换器与 `season` 路由。
- 自动化支持发现正式服 dataset，并隔离体验服测试集。
- 基线仍为 S1 v1.11.1；当时无 S2/S3 正式服数据。
