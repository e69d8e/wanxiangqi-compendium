import { describe, expect, it } from 'vitest';
import {
  allItems,
  dataByKind,
  defaultSeason,
  getSeason,
  itemById,
  meta,
  seasons,
} from '../src/data';
import { isCurrent, statusLabel } from '../src/lib/catalog';
import { coreRules, glossary, keywordGlossary, triggerKeywordGlossary, upgradeCosts } from '../src/data/mechanics';

const s1 = getSeason('s1');
const s2 = getSeason('s2');

describe('数据集完整性', () => {
  it('S1 分类数量与 meta 一致', () => {
    expect(s1.dataByKind.hero.length).toBe(86);
    expect(s1.dataByKind.player.length).toBe(21);
    expect(s1.dataByKind.talent.length).toBe(300);
    expect(s1.dataByKind.equipment.length).toBe(95);
    expect(s1.dataByKind.effect.length).toBe(101);
    expect(s1.allItems.length).toBe(603);
    expect(s1.meta.totalCount).toBe(603);
  });

  it('S2 分类数量与 meta 一致', () => {
    expect(s2.dataByKind.hero.length).toBe(98);
    expect(s2.dataByKind.player.length).toBe(22);
    expect(s2.dataByKind.talent.length).toBe(295);
    expect(s2.dataByKind.equipment.length).toBe(110);
    expect(s2.dataByKind.effect.length).toBe(118);
    expect(s2.allItems.length).toBe(643);
    expect(s2.meta.totalCount).toBe(643);
  });

  it('默认赛季导出指向 S2', () => {
    expect(defaultSeason.meta.id).toBe('s2');
    expect(meta.totalCount).toBe(643);
    expect(allItems).toBe(s2.allItems);
    expect(dataByKind).toBe(s2.dataByKind);
    expect(itemById).toBe(s2.itemById);
  });

  it('当前收录数与 meta 一致', () => {
    expect(s1.meta.currentCount).toBe(581);
    expect(s2.meta.currentCount).toBe(643);
    for (const season of seasons) {
      expect(season.allItems.filter(isCurrent).length, season.meta.id).toBe(season.meta.currentCount);
      for (const [kind, counts] of Object.entries(season.meta.counts)) {
        const items = season.dataByKind[kind as keyof typeof season.dataByKind];
        expect(items.length, `${season.meta.id}/${kind}`).toBe(counts.total);
        expect(items.filter(isCurrent).length, `${season.meta.id}/${kind}`).toBe(counts.current);
      }
    }
  });

  it('id 唯一，且条目必须有名称、来源与本地图片', () => {
    for (const season of seasons) {
      expect(season.itemById.size, season.meta.id).toBe(season.allItems.length);
      for (const item of season.allItems) {
        expect(item.name, item.id).toBeTruthy();
        expect(item.sourceUrl, item.id).toMatch(/^https?:\/\//);
        expect(item.localImage, item.id).toMatch(/^\/images\//);
        expect(item.searchText.length, item.id).toBeGreaterThan(0);
      }
    }
  });

  it('每个英雄都有技能与三段强化；S1 另有基础属性，S2 另有能量', () => {
    for (const hero of s1.heroes) {
      expect(hero.officialSkill?.name, hero.id).toBeTruthy();
      expect(hero.officialSkill?.enhancements?.length, hero.id).toBe(3);
      expect(hero.rawBaseStats?.hp, hero.id).toBeGreaterThan(0);
    }
    for (const hero of s2.heroes) {
      expect(hero.officialSkill?.name, hero.id).toBeTruthy();
      expect(hero.officialSkill?.enhancements?.length, hero.id).toBe(3);
      expect(hero.energy?.initial, hero.id).toBeGreaterThanOrEqual(0);
      expect(hero.energy?.maximum, hero.id).toBeGreaterThanOrEqual(0);
    }
  });

  it('S1 棋手都有唯一头像、唯一竖版立绘与本地双图', () => {
    const avatars = new Set<string>();
    const posters = new Set<string>();
    for (const player of s1.players) {
      expect(player.avatar, player.id).toMatch(/^https?:\/\//);
      expect(player.poster, player.id).toMatch(/^https?:\/\//);
      expect(player.localPoster, player.id).toMatch(/^\/images\/s1\/player\/.*-portrait\.webp$/);
      avatars.add(player.avatar!);
      posters.add(player.poster!);
    }
    expect(avatars.size).toBe(s1.players.length);
    expect(posters.size).toBe(s1.players.length);
  });

  it('S2 棋手都有唯一头像、来源站立绘与数值型关联卡', () => {
    const avatars = new Set<string>();
    const portraits = new Set<string>();
    for (const player of s2.players) {
      expect(player.avatar, player.id).toMatch(/^\/datasets\/s2-live-20261210\/media\//);
      expect(player.portrait, player.id).toMatch(/^\/datasets\/s2-live-20261210\/media\//);
      avatars.add(player.avatar!);
      portraits.add(player.portrait!);
      expect(player.skillSections?.length, player.id).toBeGreaterThan(0);
      for (const section of player.skillSections ?? []) {
        expect(typeof section.cardId, `${player.id}/${section.name}`).toBe('number');
      }
      for (const card of player.cards ?? []) {
        expect(typeof card.id, `${player.id}/${card.name}`).toBe('number');
        expect(card.description, `${player.id}/${card.name}`).toBeTruthy();
      }
    }
    expect(avatars.size).toBe(s2.players.length);
    expect(portraits.size).toBe(s2.players.length);
  });
});


describe('多赛季数据', () => {
  it('加载 S1 与 S2，默认赛季为 S2', () => {
    expect(seasons.map((season) => season.meta.id)).toEqual(['s1', 's2']);
    expect(defaultSeason.meta.id).toBe('s2');
    expect(getSeason('s1').meta.id).toBe('s1');
    expect(getSeason('s2').meta.id).toBe('s2');
    expect(getSeason('not-a-season')).toBe(defaultSeason);
  });

  it('每个赛季的分类、计数与索引互相一致', () => {
    for (const season of seasons) {
      expect(season.allItems.length).toBe(season.meta.totalCount);
      expect(season.allItems.filter(isCurrent).length).toBe(season.meta.currentCount);
      expect(season.itemById.size).toBe(season.allItems.length);
      for (const [kind, counts] of Object.entries(season.meta.counts)) {
        const items = season.dataByKind[kind as keyof typeof season.dataByKind];
        expect(items.length, `${season.meta.id}/${kind}`).toBe(counts.total);
        expect(items.filter(isCurrent).length, `${season.meta.id}/${kind}`).toBe(counts.current);
      }
    }
  });

  it('每个赛季的图片路径带自己的赛季前缀，不串赛季', () => {
    for (const season of seasons) {
      for (const item of season.allItems) {
        expect(item.localImage, `${season.meta.id}/${item.id}`).toMatch(
          new RegExp(`^/images/${season.meta.id}/`),
        );
      }
    }
  });
});

describe('S2 赛季内容', () => {
  it('版本信息来自 v2.2.2 公告', () => {
    expect(s2.meta.currentPatch).toBe('v2.2.2');
    expect(s2.meta.patchDate).toBe('2026-12-26');
    expect(s2.meta.verifiedAt).toBe('2026-12-26');
    expect(s2.meta.latestPatch?.version).toBe('v2.2.2');
    expect(s2.meta.latestPatch?.sourceUpdate.id).toBe('18986068');
    expect(s2.meta.latestPatch?.sourceUpdate.date).toBe('2026-12-25');
    expect(s2.meta.latestPatch?.changes[0].description).toContain('其等级 +3 调整为 +2');
    expect(s2.meta.latestPatch?.changes[0].description).toContain('10 能量调整为 6 能量');
  });

  it('S2 效果牌保留官方 FAQ 的法器穿戴补充说明', () => {
    const soulArmament = s2.itemById.get('effect-7545');
    expect(soulArmament?.name).toBe('魂附武装');
    expect(soulArmament?.readingSections).toEqual([
      {
        title: '法器获取与穿戴',
        text: '使用【魂附武装】将建木英雄转化为幻形法器。按此途径获得的法器仅限建木英雄穿戴，即使转化已觉醒的英雄得到幻形法器·觉醒，也适用这一限制。',
      },
    ]);
    expect(soulArmament?.mechanicLinks).toEqual([{ id: 'transformed-artifact', name: '幻形法器' }]);
    expect(soulArmament?.sourceUpdates).toEqual([
      {
        id: '18969232',
        date: '2026-12-09',
        title: 'S2赛季《一念·神魔》更新指引及FAQ · Q8',
        url: 'https://wxq.qq.com/cp/a20260707sfgw/newsdetail.html?newsid=18969232&tab=2',
      },
    ]);
    expect(soulArmament?.searchText).toContain('仅限建木英雄穿戴');

    const celestialCache = s2.itemById.get('effect-7125');
    expect(celestialCache?.name).toBe('天枢秘藏');
    expect(celestialCache?.readingSections?.[0].title).toBe('法器获取与穿戴');
    expect(celestialCache?.readingSections?.[0].text).toContain('从3件幻形法器·觉醒中选择1件');
    expect(celestialCache?.readingSections?.[0].text).toContain('可由任意英雄穿戴');
    expect(celestialCache?.mechanicLinks).toEqual([{ id: 'transformed-artifact', name: '幻形法器' }]);
    expect(celestialCache?.sourceUpdates?.[0].id).toBe('18969232');
    expect(celestialCache?.searchText).toContain('可由任意英雄穿戴');
  });

  it('新阵营建木与新棋手太乙已收录', () => {
    expect(s2.heroes.filter((hero) => hero.faction === '建木')).toHaveLength(13);
    const taiyi = s2.players.find((player) => player.name === '太乙');
    expect(taiyi?.skillSections?.map((section) => section.name)).toEqual([
      '日积月累',
      '超级扭蛋机',
      '作弊扭蛋',
    ]);
  });

  it('S2 公告新增的 22 张英雄卡全部在库', () => {
    const expected: Record<string, [string, number]> = {
      '叛誓者·牛魔': ['建木', 1],
      '妲己': ['建木', 1],
      '初遇神明·梦奇': ['建木', 2],
      '后羿': ['建木', 2],
      '无忧猛士·猪八戒': ['建木', 3],
      '杨戬': ['建木', 3],
      '嫦娥': ['建木', 3],
      '哪吒': ['建木', 3],
      '赎罪之焰·太乙真人': ['建木', 4],
      '最初的神职者·姜子牙': ['建木', 4],
      '盘古': ['建木', 4],
      '齐天大圣·孙悟空': ['建木', 5],
      '女娲': ['建木', 5],
      '真假女帝·武则天': ['河洛', 2],
      '永不失约·百里守约': ['河洛', 4],
      '神巫·云中神君': ['大河流域', 3],
      '桑启': ['无阵营', 1],
      '王昭君': ['无阵营', 2],
      '金蝉': ['无阵营', 3],
      '宫本武藏': ['无阵营', 4],
      '暃': ['无阵营', 4],
      '伽罗': ['无阵营', 5],
    };
    for (const [name, [faction, quality]] of Object.entries(expected)) {
      const hero = s2.heroes.find((entry) => entry.name === name);
      expect(hero, name).toBeTruthy();
      expect(hero?.faction, name).toBe(faction);
      expect(hero?.quality, name).toBe(quality);
    }
  });

  it('S2 公告删除的 18 个天赋不再收录', () => {
    const removed = [
      '资深猎头', '限制性进化', '全域共鸣', '以物易物', '古币翻新', '献祭之赐',
      '暴君归来', '卧龙威势', '勇冠三军', '乘胜追击', '生命绽放', '图腾启灵',
      '协同一致', '身外身', '宝盒', '战争头牌', '崛起', '双生突袭',
    ];
    expect(s2.talents.filter((talent) => removed.includes(talent.name))).toEqual([]);
  });

  it('8 件装备使用 S2 改名后的名称', () => {
    const renamed = ['魂归低语', '魔力洪流', '御法斗篷', '枯萎魔铠', '独锋', '余烬之拥', '剃魂利爪', '魔涌莲花'];
    const previous = ['虚无法杖', '痛苦面具', '魔女斗篷', '不祥征兆', '冥王', '红魔', '御灵之纱', '灵泉项链'];
    for (const name of renamed) {
      expect(s2.equipment.some((entry) => entry.name === name), name).toBe(true);
    }
    for (const name of previous) {
      expect(s2.equipment.some((entry) => entry.name === name), name).toBe(false);
    }
  });
});

describe('公告修订层（S1）', () => {
  const card = (playerName: string, cardId: number) => {
    const player = s1.players.find((entry) => entry.name === playerName);
    return player?.cards?.find((entry) => Number(entry.id) === cardId);
  };

  it('嬴律「并购红利」采用 v1.11.1 文案', () => {
    const target = card('嬴律', 94352);
    expect(target?.description).toContain('单回合内合成第4次');
    expect(target?.sourceUpdate?.id).toBe('18956191');
    expect(statusLabel(s1.itemById.get('player-43')!)).toBe('当前收录');
  });

  it('乔汐「潮汐的交响」采用 v1.9.4 文案', () => {
    const target = card('乔汐', 92210);
    expect(target?.description).toContain('触发2次');
    expect(target?.sourceUpdate?.id).toBe('18943094');
  });

  it('安琪拉模块数值按 v1.9.1 修订', () => {
    expect(card('安琪拉', 95153)?.description).toContain('30%');
    expect(card('安琪拉', 95163)?.description).toContain('125%');
  });

  it('无法裁定的数值分歧必须保留提示', () => {
    const sunbin = s1.itemById.get('hero-sunbin');
    expect(sunbin?.caveat).toContain('50+100%');
  });
});

describe('玩法机制数据', () => {
  it('升级能量五段合计 87', () => {
    expect(upgradeCosts.map((step) => step.cost)).toEqual([7, 13, 17, 23, 27]);
    expect(upgradeCosts.reduce((sum, step) => sum + step.cost, 0)).toBe(87);
  });

  it('核心规则与关键词覆盖', () => {
    expect(coreRules.length).toBeGreaterThanOrEqual(9);
    expect(glossary.length).toBeGreaterThanOrEqual(18);
    expect(triggerKeywordGlossary.length).toBe(11);
    expect(keywordGlossary.length).toBe(18);
    expect(keywordGlossary.map((entry) => entry.term)).toEqual(expect.arrayContaining([
      '登场', '夺取', '牺牲', '整备', '开团', '闪现', '复生', '退场', '凯旋', '败阵', '图腾',
      '完美复生', '觉醒', '临时等级', '永久等级', '阿科米亚核心', '转瞬', '古币',
    ]));
    for (const entry of keywordGlossary) {
      expect(entry.timing, entry.term).toBeTruthy();
      expect(entry.definition.length, entry.term).toBeGreaterThan(12);
    }
  });
});
