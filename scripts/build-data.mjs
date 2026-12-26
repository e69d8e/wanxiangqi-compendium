import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("../", import.meta.url));
const outputDir = path.join(rootDir, "src", "data");

const OFFICIAL_GUIDE_URL = "https://wxq.qq.com/cp/a202609xszy/";
const OFFICIAL_CARD_URL = "https://wxq.qq.com/cp/a20260707sfgw/index.html";
const KNOWLEDGE_SITE_URL = "https://wzwxq.com";
// 公告修订层：官方卡面快照可能落后于正式服公告，以下条目按公告“调整后”原文覆盖。
const SOURCE_V191 = { id: "18940994", date: "2026-11-05" };
const SOURCE_V194 = { id: "18943094", date: "2026-11-06" };
const SOURCE_V1111 = { id: "18956191", date: "2026-11-19" };
const PATCH_DESCRIPTION =
  "合成英雄时，获得1能量，每回合限3次。单回合内合成第4次时随机获得1张场上英雄的复制。";
const PATCH_SOURCE = SOURCE_V1111;
// v1.9.4（18943094）将乔汐秘技牌“潮汐的交响”由触发 3 次 / 额外 +5 改为 2 次 / 额外 +3；
// 2026-11-28 核对官网原生图鉴（589094_oscard_new_16.js）补全末尾括号说明。
const QIAOXI_TIDE_CARD_ID = 92210;
const QIAOXI_TIDE_DESCRIPTION =
  "场上随机英雄等级+5，触发2次，若对象为温柔呼唤的英雄则额外等级+3，每次使用后，触发次数+2（优先随机温柔呼唤的英雄）。";
const QIAOXI_TIDE_SOURCE = SOURCE_V194;

const CARD_OVERRIDES = [
  {
    player: "嬴律",
    cardId: 94352,
    text: PATCH_DESCRIPTION,
    source: PATCH_SOURCE,
    reason: "v1.11.1 将复制条件由“每回合能量达到上限”改为“单回合内合成第4次”。",
  },
  {
    player: "乔汐",
    cardId: QIAOXI_TIDE_CARD_ID,
    text: QIAOXI_TIDE_DESCRIPTION,
    source: QIAOXI_TIDE_SOURCE,
    reason: "v1.9.4 将触发次数 3→2、额外等级 +5→+3。",
  },
  {
    player: "乔汐",
    cardId: 92299,
    text: "使用技能，随机获得1张3-5阶的转瞬英雄牌。",
    source: SOURCE_V191,
    reason: "v1.9.1 将召唤范围由 2-5 阶提升为 3-5 阶。",
  },
  {
    player: "嬴律",
    cardId: 94302,
    text: "棋手升级时获得3能量，满级后每回合获得2次临时刷新。",
    source: SOURCE_V191,
    reason: "v1.9.1 将升级返能由 2 能量提升为 3 能量。",
  },
  {
    player: "嬴律",
    cardId: 94362,
    text: "能量可用至-15。回合结束时若能量为负，则下回合获得的能量-2。决策颁布者额外特权：不受到惩罚，回合结束时每有1名其他玩家能量为负，则下回合获得2能量。",
    source: SOURCE_V191,
    reason:
      "v1.9.1 将结算点由“回合开始时/本回合”改为“回合结束时/下回合”，并重写颁布者特权。",
  },
  {
    player: "安琪拉",
    cardId: 95153,
    text: "飞行器继承连接英雄30%的攻击速度。",
    source: SOURCE_V191,
    reason: "v1.9.1 将继承攻速由 25% 提升为 30%。",
  },
  {
    player: "安琪拉",
    cardId: 95163,
    text: "开战后15秒内，飞行器继承连接英雄125%的法术攻击力。",
    source: SOURCE_V191,
    reason: "v1.9.1 将继承法攻由 100% 提升为 125%。",
  },
];
const OMITTED_METADATA_KEYS = new Set([
  "posterSource",
  "avatarSource",
  "sourceCollection",
  // S2 数据集的 statModels 是未文档化的成长数值模型（每英雄约 19 KB，合计 1.8 MB），
  // 站点未展示也无法核对口径，原始数据保留在 .research 源文件中。
  "statModels",
  // S2 棋手的 datasetReading 与 skillSections[].cards 重复；关联卡已在下方汇总为 cards。
  "datasetReading",
]);

// 官方 S1 棋手双图源映射：
// - avatar：腾讯官网原生图鉴（589094_oscard_new_16.js → lords[].icon，544×544 无白边满幅方图），
//   修复官网文章 CMS（osgamewsq_info_article_3019.json）将镜、玉环、弈星、孙小宾、闹闹的头像误配为香香的问题。
// - poster：腾讯官网角色档案竖版立绘（osgamewsq_info_article_3019.json → basicInfo.kv_m，750×960），
//   替换原先 3840×1480 超宽 PC 横幅在 3:4 详情抽屉内严重裁切半张脸的问题。
const OFFICIAL_S1_PLAYER_MEDIA = {
  小妲己: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/7e00b12adcc7c6a48bf625aa91e2454f.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_cf3860d3_M%E7%AB%AF.jpg",
  },
  瑶妹: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/b70ff9e54e3a0d76fba729a5bbb1c792.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_2c4369c8_M%E7%AB%AF.jpg",
  },
  阿离: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/50ad0883c3bc185ffdd198263ab65466.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_39d1fde1_M%E7%AB%AF.jpg",
  },
  镜: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/aa7d598f183346447345b42eecd99669.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_b6fa1924_M%E7%AB%AF.jpg",
  },
  乔汐: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/1b87c6a9b387b9a6bd48cefaf2967209.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_81038ea4_M%E7%AB%AF.jpg",
  },
  常小娥: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/585ca34d534d39608202e4be766a675c.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260819_815b5347_M-%E5%B8%B8%E5%B0%8F%E5%A8%A5.jpg",
  },
  玉环: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/76faabc5c6c354f8221b789e17058253.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_297566bd_M%E7%AB%AF.jpg",
  },
  庄小鱼: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/93093539e579d83840f98dfb6e200adf.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_0f3d885e_M%E7%AB%AF.jpg",
  },
  马可: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/b3fd4e0aa4faaf1c23804e7a554e0ba3.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_b8e65b9c_M%E7%AB%AF.jpg",
  },
  白歌: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/63b4742b5a23950a558afc07e5622296.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_62395763_M%E7%AB%AF.jpg",
  },
  昭君: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/38353de545d3bc7eef4e286b4243faa8.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_2f9bffde_M%E7%AB%AF.jpg",
  },
  班叔: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/ad8947e7d30e55756a7d76896f46ea29.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_921707c7_M%E7%AB%AF.jpg",
  },
  弈星: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/d7b23b766a880df73d7d59f9c679cd40.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260818_b7385a8b_M-%E5%BC%88%E6%98%9F.jpg",
  },
  孙小宾: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/b44fa31d1cefd1f812cef5901bb5db0c.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_f52479d2_M%E7%AB%AF.jpg",
  },
  明先生: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/6db784af711d4b968c0d407a70360b63.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_577c97d0_M%E7%AB%AF.jpg",
  },
  闹闹: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/b64c5e798a8705e1d0bb4077dde7fc5f.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_0d7017a7_M%E7%AB%AF.jpg",
  },
  姜导: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/434ca597839b623d436a73232fe0619d.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_ce4cab90_M%E7%AB%AF.jpg",
  },
  嬴律: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/168aae5e0b3a8a4528ddd89bb14868e7.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_5535d7ed_M%E7%AB%AF.jpg",
  },
  香香: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/ee127a1c111ea90f739f985fb99b0040.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_6078fcd9_M%E7%AB%AF.jpg",
  },
  安琪拉: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/c43f858a6825abf330ce927a5a000aac.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260818_a90d72af_M-%E5%AE%89%E7%90%AA%E6%8B%89.jpg",
  },
  武凤: {
    avatar: "https://game-os-cos.kohsocialapp.qq.com/manage/custom_os_lord_haibao_auto/ec889eb712700084082b38004774d136.png",
    poster: "https://vasd-cms.qq.com/vasd-cms/media/osgamewsq/20260817_fbe2707d_M%E7%AB%AF.jpg",
  },
};

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(rootDir, relativePath), "utf8"));
}

function withoutOmittedMetadata(value) {
  if (Array.isArray(value)) {
    return value.map(withoutOmittedMetadata);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !OMITTED_METADATA_KEYS.has(key))
        .map(([key, nested]) => [key, withoutOmittedMetadata(nested)]),
    );
  }
  return value;
}

function collectSearchText(value, parts) {
  if (value == null || typeof value === "boolean") return;
  if (Array.isArray(value)) {
    for (const entry of value) collectSearchText(entry, parts);
    return;
  }
  if (typeof value === "object") {
    for (const nested of Object.values(value)) collectSearchText(nested, parts);
    return;
  }
  const text = String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text) parts.push(text);
}

function makeSearchText(item) {
  const parts = [];
  const directKeys = [
    "id",
    "rawId",
    "name",
    "type",
    "explorerType",
    "faction",
    "quality",
    "original",
    "description",
    "rawDescription",
    "formal",
    "awakening",
    "acquisition",
    "subtype",
    "equipmentType",
    "combatCategory",
    "talentGroup",
    "talentStage",
    "officialKeywords",
    "resource",
    "trigger",
    "related",
    "receivers",
    "axis",
    "economy",
    "start",
  ];

  for (const key of directKeys) collectSearchText(item[key], parts);
  collectSearchText(item.officialSkill, parts);

  for (const key of ["relatedCards", "derivedCards"]) {
    for (const card of item[key] ?? []) {
      collectSearchText(
        [card.name, card.descriptionPlain, card.description, card.rawDescription],
        parts,
      );
    }
  }

  for (const section of item.skillSections ?? []) {
    collectSearchText(
      [section.type, section.name, section.text, section.cardId],
      parts,
    );
  }
  for (const section of item.readingSections ?? []) {
    collectSearchText([section.title, section.text], parts);
  }
  for (const source of item.sourceUpdates ?? []) {
    collectSearchText([source.id, source.date, source.title], parts);
  }
  for (const card of item.cards ?? []) {
    collectSearchText(
      [card.id, card.name, card.description, card.rawDescription],
      parts,
    );
  }

  return [...new Set(parts)].join(" ").toLocaleLowerCase("zh-CN");
}

function withCommonFields(item, kind, season) {
  if (!item.id) throw new Error(`${kind} 条目缺少 id：${item.name ?? "未知"}`);
  const sourceUrl =
    kind === "player"
      ? `${season.sourceUrl}players`
      : `${season.sourceUrl}explore/${encodeURIComponent(item.id)}`;

  return {
    ...item,
    kind,
    searchText: makeSearchText(item),
    localImage: `/images/${season.id}/${kind}/${item.id}.webp`,
    sourceUrl,
    officialUrl: `${OFFICIAL_CARD_URL}#${kind === "player" ? "page3" : "page4"}`,
  };
}

function normalizeCatalog(catalog, kind, season) {
  return catalog.items.map((sourceItem) => {
    const merged = withoutOmittedMetadata({
      ...(catalog.itemDefaults ?? {}),
      ...sourceItem,
    });
    return withCommonFields(merged, kind, season);
  });
}

const PLAYER_CARD_KEYS = [
  "id",
  "name",
  "description",
  "rawDescription",
  "path",
  "sourceUrl",
  "shopBuyCost",
  "previewCardIDs",
  "sourceCardIDs",
];

// S2 棋手把关联卡拆在 skillSections[].cards 与 datasetReading.otherCards 中，
// datasetReading.cardCount 是数据集给出的权威计数；这里汇总成与 S1 一致的 cards 列表。
function derivePlayerCards(sourcePlayer) {
  const reading = sourcePlayer.datasetReading;
  if (!reading) return undefined;

  const cards = [];
  const seen = new Set();
  const push = (card) => {
    if (seen.has(card.id)) return;
    seen.add(card.id);
    cards.push({
      id: Number(card.id),
      name: card.name,
      description: card.description,
      ...(Array.isArray(card.previewCardIDs)
        ? { previewCardIDs: card.previewCardIDs.map(Number) }
        : {}),
    });
  };
  for (const section of sourcePlayer.skillSections ?? []) {
    for (const card of section.cards ?? []) push(card);
  }
  for (const card of reading.otherCards ?? []) push(card);

  if (reading.cardCount != null && cards.length !== reading.cardCount) {
    throw new Error(
      `${sourcePlayer.name} 关联卡数量与数据集不一致：汇总 ${cards.length}，cardCount ${reading.cardCount}`,
    );
  }
  return cards;
}

// S1 技能段已是站点结构（部分条目没有 cardId）；S2 技能段附带嵌套卡牌且 cardId 为字符串，
// 这里把 S2 技能段整理为与 S1 相同的字段。
function normalizeSkillSection(section) {
  if (!Array.isArray(section.cards)) return section;
  const cardId = Number(section.cardId);
  if (!Number.isFinite(cardId)) {
    throw new Error(`技能段缺少数值 cardId：${section.name ?? "未知"}`);
  }
  return {
    type: section.type,
    name: section.name,
    text: section.text,
    cardId,
    currentOfficial: section.cards[0]?.currentOfficial ?? true,
  };
}

function normalizePlayer(sourcePlayer, season, overrides) {
  const derivedCards = derivePlayerCards(sourcePlayer);
  const player = withoutOmittedMetadata(sourcePlayer);
  const id = player.id ?? `player-${player.lordId}`;
  if (!player.lordId && !player.id) {
    throw new Error(`棋手缺少 id/lordId：${player.name ?? "未知"}`);
  }

  const normalized = {
    ...player,
    id,
    ...(player.rawId == null && player.lordId != null
      ? { rawId: String(player.lordId) }
      : {}),
    versionStatus: player.versionStatus ?? "current_official",
  };

  const officialMedia =
    season.id === "s1" ? OFFICIAL_S1_PLAYER_MEDIA[player.name] : undefined;
  if (officialMedia) {
    normalized.avatar = officialMedia.avatar;
    normalized.poster = officialMedia.poster;
    normalized.localPoster = `/images/${season.id}/player/${id}-portrait.webp`;
  }

  if (Array.isArray(player.cards)) {
    normalized.cards = player.cards.map((sourceCard) => {
      const card = Object.fromEntries(
        PLAYER_CARD_KEYS.filter((key) => key in sourceCard).map((key) => [
          key,
          sourceCard[key],
        ]),
      );
      const override = overrides.find(
        (entry) =>
          entry.player === player.name && entry.cardId === Number(card.id),
      );
      if (override) {
        card.description = override.text;
        card.rawDescription = override.text;
        card.sourceUpdate = { ...override.source };
        card.imageStatus = "已按公告修订；卡面图片保留官网原件";
      }
      return card;
    });
  } else if (derivedCards) {
    normalized.cards = derivedCards;
  }

  if (Array.isArray(normalized.skillSections)) {
    normalized.skillSections = normalized.skillSections.map((section) => {
      const base = normalizeSkillSection(section);
      const override = overrides.find(
        (entry) =>
          entry.player === player.name && entry.cardId === base.cardId,
      );
      if (!override) return base;
      return {
        ...base,
        text: override.text,
        sourceUpdate: { ...override.source },
        imageStatus: "已按公告修订；卡面图片保留官网原件",
      };
    });
  }

  if (overrides.length > 0 && player.name === "乔汐" && Array.isArray(normalized.skillSections)) {
    if (!normalized.skillSections.some((section) => section.name === "潮汐的交响")) {
      normalized.skillSections = [
        ...normalized.skillSections,
        {
          type: "秘技牌",
          name: "潮汐的交响",
          text: QIAOXI_TIDE_DESCRIPTION,
          cardId: QIAOXI_TIDE_CARD_ID,
          currentOfficial: true,
          sourceUpdate: { ...QIAOXI_TIDE_SOURCE },
        },
      ];
    }
  }

  return withCommonFields(normalized, "player", season);
}

function countCurrent(items) {
  return items.filter((item) => item.versionStatus !== "historical_pending").length;
}

function assertUniqueIds(items, label) {
  const ids = new Set();
  for (const item of items) {
    if (ids.has(item.id)) throw new Error(`${label} 存在重复 id：${item.id}`);
    ids.add(item.id);
  }
}

async function writeJson(targetDir, filename, value) {
  await writeFile(path.join(targetDir, filename), `${JSON.stringify(value, null, 2)}\n`);
}

const ITEM_CAVEATS = {
  "hero-sunbin":
    "2026-11-28 直接核对腾讯官网原生图鉴接口（589094_oscard_new_1.js）与镜像图鉴，均写作“100+100% 法术攻击力”；多家早期第三方攻略写作“50+100% 法术攻击力（总伤害 90）”。本站按官网图鉴展示，实战以端内技能说明为准。",
};

const catalogDefinitions = [
  { kind: "hero", input: "hero.json", output: "heroes.json" },
  { kind: "equipment", input: "equipment.json", output: "equipment.json" },
  { kind: "talent", input: "talent.json", output: "talents.json" },
  { kind: "effect", input: "effect.json", output: "effects.json" },
];

const seasonsConfig = await readJson("seasons.config.json");
const seasons = seasonsConfig.seasons.toSorted((a, b) => a.order - b.order);
if (!seasons.some((season) => season.id === seasonsConfig.defaultSeason)) {
  throw new Error(`默认赛季 ${seasonsConfig.defaultSeason} 不在 seasons 列表中`);
}

async function readPlayerSource(relativePath) {
  const value = await readJson(relativePath);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value.items)) return value.items;
  throw new Error(`${relativePath} 不是棋手数组或 { items: [] } 数据集`);
}

for (const season of seasons) {
  if (season.status === "test") {
    throw new Error(`体验服赛季 ${season.id} 不允许进入站点数据`);
  }
  const seasonOutputDir = path.join(outputDir, "seasons", season.id);
  await mkdir(seasonOutputDir, { recursive: true });
  const overrides = season.research.announcementOverrides ? CARD_OVERRIDES : [];
  const datasets = {};

  for (const definition of catalogDefinitions) {
    const catalog = await readJson(
      `${season.research.catalogs}/${definition.input}`,
    );
    const items = normalizeCatalog(catalog, definition.kind, season);
    for (const item of items) {
      if (ITEM_CAVEATS[item.id]) item.caveat = ITEM_CAVEATS[item.id];
    }
    assertUniqueIds(items, `${season.id}/${definition.kind}`);
    datasets[definition.kind] = items;
    await writeJson(seasonOutputDir, definition.output, items);
  }

  const playerSources = Array.isArray(season.research.players)
    ? season.research.players
    : [season.research.players];
  const playerInputs = [];
  for (const source of playerSources) {
    playerInputs.push(...(await readPlayerSource(source)));
  }
  const players = playerInputs.map((player) =>
    normalizePlayer(player, season, overrides),
  );
  assertUniqueIds(players, `${season.id}/player`);
  datasets.player = players;
  await writeJson(seasonOutputDir, "players.json", players);

  for (const override of overrides) {
    const player = players.find((entry) => entry.name === override.player);
    const card = player?.cards?.find(
      (entry) => Number(entry.id) === override.cardId,
    );
    if (
      card?.description !== override.text ||
      card?.rawDescription !== override.text
    ) {
      throw new Error(
        `${override.player} 关联卡 ${override.cardId} 的公告修订文案未正确写入`,
      );
    }
    if (
      card?.sourceUpdate?.id !== override.source.id ||
      card?.sourceUpdate?.date !== override.source.date
    ) {
      throw new Error(
        `${override.player} 关联卡 ${override.cardId} 的公告来源未正确写入`,
      );
    }
    const section = player?.skillSections?.find(
      (entry) => Number(entry.cardId) === override.cardId,
    );
    if (section && section.text !== override.text) {
      throw new Error(
        `${override.player} 技能段 ${override.cardId} 的公告修订文案未同步`,
      );
    }
  }

  const categories = Object.fromEntries(
    ["hero", "equipment", "talent", "effect", "player"].map((kind) => [
      kind,
      {
        totalCount: datasets[kind].length,
        currentCount: countCurrent(datasets[kind]),
      },
    ]),
  );
  const allItems = Object.values(datasets).flat();
  const counts = Object.fromEntries(
    Object.entries(categories).map(([kind, count]) => [
      kind,
      { total: count.totalCount, current: count.currentCount },
    ]),
  );
  const meta = {
    id: season.id,
    label: season.label,
    shortLabel: season.shortLabel,
    status: season.status,
    order: season.order,
    isDefault: season.id === seasonsConfig.defaultSeason,
    datasetId: season.datasetId,
    currentPatch: season.meta.currentPatch,
    patchDate: season.meta.patchDate,
    verifiedAt: season.meta.verifiedAt,
    season: season.label,
    totalCount: allItems.length,
    currentCount: countCurrent(allItems),
    currentDefinition: "versionStatus !== 'historical_pending'",
    categories,
    // Keep the compact aliases used by the existing CatalogMeta type as well.
    counts,
    officialUrl: season.meta.officialUrl ?? "https://wxq.qq.com/",
    officialGuideUrl:
      season.meta.officialGuideUrl ?? "https://wxq.qq.com/cp/a202609xszy/",
    sourceUrl: season.sourceUrl,
    knowledgeSiteUrl: season.sourceUrl,
    ...(season.meta.latestPatch
      ? { latestPatch: season.meta.latestPatch }
      : {}),
  };
  await writeJson(seasonOutputDir, "meta.json", meta);

  console.log(
    `数据构建完成 [${season.id}]：总计 ${meta.totalCount}，当前 ${meta.currentCount}\n` +
      Object.entries(categories)
        .map(
          ([kind, count]) =>
            `${kind}: total=${count.totalCount}, current=${count.currentCount}`,
        )
        .join("\n"),
  );

  const caveated = [...datasets.hero, ...datasets.player].filter(
    (item) => item.caveat,
  );
  if (
    overrides.length > 0 &&
    caveated.length !== Object.keys(ITEM_CAVEATS).length
  ) {
    throw new Error(`${season.id} 的 ITEM_CAVEATS 未被完整写入条目`);
  }
  if (caveated.length > 0) {
    console.log(
      `数值分歧提示 [${season.id}]：${caveated.map((item) => item.name).join("、")}`,
    );
  }
}
