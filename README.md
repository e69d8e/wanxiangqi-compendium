# 万象棋谱 · 王者万象棋资料库

> **在线访问**：<https://wanxiangqi-compendium.netlify.app> · **源码仓库**：<https://github.com/e69d8e/wanxiangqi-compendium>
> 正式服多赛季资料库 · 当前 S2 v2.2.2 · 资料核验至 2026-12-26 · 643 条结构化条目
> [![Deploy to Netlify](https://github.com/e69d8e/wanxiangqi-compendium/actions/workflows/deploy.yml/badge.svg)](https://github.com/e69d8e/wanxiangqi-compendium/actions/workflows/deploy.yml)

一个可离线部署、可全文检索的《王者万象棋》资料站：英雄、棋手、天赋、装备、效果牌、玩法机制与版本公告修订，全部结构化整理，并逐条标注来源与核验状态。

![风格](https://img.shields.io/badge/风格-棋盘档案馆-0D211C) ![数据](https://img.shields.io/badge/收录-643_条-brightgreen) ![赛季](https://img.shields.io/badge/正式服-S2_v2.2.2-D6B878)

## 内容

- **643 条 S2 资料**：英雄 98 · 装备 110 · 天赋 295 · 效果牌 118 · 棋手 22。后续正式赛季会以独立数据和独立页面加入。
- **多赛季独立归档**：顶栏切换 S2（当前）与 S1（归档，603 条：英雄 86 · 装备 95 · 天赋 300 · 效果牌 101 · 棋手 21）；每个赛季有自己的数量、版本、公告修订、图片与搜索索引，旧赛季不会被覆盖。
- **详情抽屉**：卡牌效果 / 官方公告补充（不改写卡面原文，附公告或 FAQ 链接）/ 觉醒效果 / 英雄技能与 10·40·100 级强化 / 基础属性 / 等级成长 / 棋手技能·秘技·专属 / 关联卡 / 获取方式 / 来源链接。
- **全站搜索**（⌘K / Ctrl K，↑↓ 选择 / ↵ 打开 / ESC 关闭）、分类维度筛选、卡片与紧凑列表双视图、URL 同步（含 `season`）、分页。
- **玩法机制页**：11 条核心规则、36 条术语释义（18 条基础 + 11 条触发关键词 + 7 条相关机制）、棋手升级能量阶梯与计算器、最新版本公告对照。
- **来源与核验页**：证据分层、数据边界、各分类实际收录数。
- **公告修订层**：官方公告“调整后”原文直接覆盖卡面滞后文本，抽屉内可看到「修订公告 / 相关公告」标识。

数据口径、逐条公告比对与未决项见 [VERIFICATION.md](./VERIFICATION.md)；字段与管线细节见 [DATA_NOTES.md](./DATA_NOTES.md)；视觉设计见 [DESIGN.md](./DESIGN.md)；赛季状态、数据源与更新历史见 [WANXIANGQI.md](./WANXIANGQI.md)。

## 界面一览

| | |
| --- | --- |
| ![首页](docs/screenshots/home-desktop.jpg) | ![英雄棋谱](docs/screenshots/heroes-grid.jpg) |
| 首页：棋阵、603 条统计、阵营分布、赛季校勘 | 英雄棋谱：搜索 + 阵营/品阶/状态筛选 + 双视图 |
| ![英雄详情](docs/screenshots/hero-detail.jpg) | ![数值分歧提示](docs/screenshots/numeric-dispute.jpg) |
| 详情抽屉：卡牌效果/觉醒/技能节点/属性/成长 | 无法裁定的数值分歧会显式提示，而不是装作确定 |
| ![玩法机制](docs/screenshots/mechanics.jpg) | ![来源与核验](docs/screenshots/sources.jpg) |
| 玩法机制：核心规则、能量阶梯与计算器 | 来源与核验：证据分层与数据边界 |

移动端（390×844）逐页实测无横向溢出：![移动端首页](docs/screenshots/home-mobile.jpg)

截图摄于 S1 时期，首页统计数字为当时的 603 条；当前 S2 为 643 条。

## 技术栈

Vite 6 + React 19 + TypeScript（ES2023），hash 路由与按赛季/路由动态拆包，无后端、无运行时网络请求，全部数据与图片随构建产物发布。样式按 CSS `@layer` 模块化拆分至 `src/styles/`（深墨绿 / 青玉 / 鎏金），全面采用 `rem` 与 OS 字号缩放、`color-scheme: dark`、`forced-colors`、原生 `<dialog>` 模态与顶层动画、容器查询卡片、可键盘滚动的粘性数据表、IME 安全回车与 `prefers-reduced-motion`。

## 本地开发

```bash
npm install
npm run dev      # http://localhost:5173
```

## 构建

```bash
npm run build:data # 由 .research/seasons/<id> 重建 src/data/seasons/<id>
npm run build      # 产物输出到 dist/
npm run preview  # 本地预览构建产物
```

> macOS 提示：若 `rollup` 原生模块报 `different Team IDs` 的 `dlopen` 错误，是当前 Node 运行时的代码签名与预编译二进制不一致所致，换用 Homebrew 的 Node（adhoc 签名）即可正常构建：
>
> ```bash
> export PATH="/opt/homebrew/bin:$PATH"
> npm run build
> ```

## 持续部署（push 即上线）

仓库已通过 **GitHub Actions** 与 Netlify 站点连通：推送到 `main` 或手动触发 `.github/workflows/deploy.yml` 时，CI 依次执行 `npm ci` → `npm test`（37 条断言）→ `npm run validate:data` → `npm run build`，再用 Netlify CLI 做生产部署；任何一步失败都不会覆盖线上版本。

需要两个仓库机密（已配置）：

| Secret | 说明 |
| --- | --- |
| `NETLIFY_AUTH_TOKEN` | Netlify 个人访问令牌，用于 CLI 认证 |
| `NETLIFY_SITE_ID` | 站点 ID `20d9a79f-37e0-4ac1-a58d-e511d7486c7f` |

> 说明：Netlify 开放 API 没有“绑定 Git 仓库”的方法（只有 `unlinkSiteRepo`），原生 Git 集成必须走 GitHub App 的 OAuth 授权流程；因此这里用 CLI + Actions 完成等效的持续部署，效果是推送即上线，Netlify 后台的 Deploys 列表会显示由 API/CLI 触发的生产部署。

## 每周自动更新

每周六 10:00（Asia/Shanghai），一个 DSH 定时任务会新建会话执行完整周更：抓取官网目录/棋手与官方公告 → 对比本地基线 → 有新内容时重建数据、跑测试与校验 → 推送 `main` → 等待 GitHub Actions 部署 → 轮询线上资源哈希确认 Netlify 已更新。没有内容变化时不产生空提交。

```bash
npm run sync:live          # 发现正式赛季并抓取对比，只读
npm run sync:live:write    # 有变化时写入 .research 与赛季配置
npm run build:data         # 重建赛季数据
npm run images             # 补齐赛季图片
npm run check:netlify      # 对比本地 dist 与线上 /assets，默认最多等 300 秒
```

完整流程、需要同步的硬编码口径、公告核对规则与失败处理见 [docs/AUTOMATION.md](./docs/AUTOMATION.md)。

## 部署到 Netlify

线上站点：<https://wanxiangqi-compendium.netlify.app>（Netlify 项目 `wanxiangqi-compendium`，站点 ID `20d9a79f-37e0-4ac1-a58d-e511d7486c7f`），当前部署由 Netlify CLI 完成：

```bash
npm install -g netlify-cli
netlify login                 # 或 NETLIFY_AUTH_TOKEN=... 免交互
netlify link                  # 关联已有站点 wanxiangqi-compendium
netlify deploy --prod --dir=dist --message "..."   # 生产部署
# 或者让 Netlify 远程构建：netlify deploy --build --prod
```

仓库已包含 `netlify.toml`，无需额外配置：

- 构建命令：`npm run build`
- 发布目录：`dist`
- 已配置 SPA 重写（`/* → /index.html`，200）、`/assets/*` 与 `/images/*` 缓存头，以及基础安全响应头。
- Node 版本锁定为 22。

方式一：把仓库推到 Git 平台（GitHub/GitLab），在 Netlify 选择 “Import from Git”，保留默认读取 `netlify.toml` 即可。

方式二：本地构建后，把 `dist/` 目录拖到 Netlify Drop 页面直接发布。

## 测试

```bash
npm test              # 38 条断言：数据完整性、多赛季隔离、知识库同步、公告修订层、数值分歧提示、机制数据、hash 路由
npm run validate:data # 管线侧校验：数量口径、id 唯一、图片齐全、赛季隔离、7 条公告修订、禁用词
```

两层校验互补：`npm test` 面向仓库内已生成的数据与纯函数，`validate:data` 面向原始抓取与构建过程。`validate:data` 要求每个条目的本地图片都存在；S2 的 643 张主图现已全部补齐（85 张横幅式效果牌在方图框中的裁切为已知展示取舍，详见 [VERIFICATION.md](./VERIFICATION.md)）。

## 数据更新

```bash
npm run build:data      # 由 .research/seasons/<id> 重建 src/data/seasons/<id>/*.json
npm run validate:data   # 校验数量口径、id 唯一、图片齐全、赛季隔离、公告修订文案与禁用词
npm run images          # 同步本地图片到 public/images/<id>/
```

## 目录结构

```
src/
  components/   首页、目录、详情抽屉、全站搜索、机制页、来源页等
  data/         构建产出的分赛季 JSON 与 mechanics.ts
  data/seasons/<id>/  单个赛季的 heroes/players/talents/equipment/effects/meta
  lib/          hash 路由与目录筛选工具
  styles/       按 @layer 拆分的模块化样式（layers / tokens / base / layout / components / pages）
scripts/        build-data / download-images / validate-data / sync-live / check-netlify
public/images/<id>/<kind>/  按赛季隔离的本地图片
seasons.config.json         赛季清单与版本元数据
WANXIANGQI.md               赛季状态、数据源、公告与更新历史知识库
```

## 免责声明

本项目为非官方粉丝向资料整理，与腾讯及《王者万象棋》官方无关；卡面与技能原文版权归原权利方所有。站内数据以正式服正式赛季为基线（当前 S2、v2.2.2），公告修订优先于静态卡面；体验服测试集不进入正式页面；社区来源的升级能量等数值已明确标注「待端内复核」。发现错漏欢迎对照 [VERIFICATION.md](./VERIFICATION.md) 的复现方式提交修正。
