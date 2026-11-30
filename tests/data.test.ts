import { describe, expect, it } from 'vitest';
import {
  allItems,
  dataByKind,
  defaultSeason,
  getSeason,
  heroes,
  itemById,
  meta,
  players,
  seasons,
} from '../src/data';
import { isCurrent, statusLabel } from '../src/lib/catalog';
import { coreRules, glossary, keywordGlossary, triggerKeywordGlossary, upgradeCosts } from '../src/data/mechanics';

describe('数据集完整性', () => {
  it('分类数量与 meta 一致', () => {
    expect(heroes.length).toBe(86);
    expect(players.length).toBe(21);
    expect(dataByKind.talent.length).toBe(300);
    expect(dataByKind.equipment.length).toBe(95);
    expect(dataByKind.effect.length).toBe(101);
    expect(allItems.length).toBe(603);
    expect(meta.totalCount).toBe(603);
  });

  it('当前收录数与 meta 一致', () => {
    expect(allItems.filter(isCurrent).length).toBe(meta.currentCount);
    expect(meta.currentCount).toBe(581);
    for (const [kind, counts] of Object.entries(meta.counts)) {
      const items = dataByKind[kind as keyof typeof dataByKind];
      expect(items.length, kind).toBe(counts.total);
      expect(items.filter(isCurrent).length, kind).toBe(counts.current);
    }
  });

  it('id 唯一，且条目必须有名称、来源与本地图片', () => {
    expect(itemById.size).toBe(allItems.length);
    for (const item of allItems) {
      expect(item.name, item.id).toBeTruthy();
      expect(item.sourceUrl, item.id).toMatch(/^https?:\/\//);
      expect(item.localImage, item.id).toMatch(/^\/images\//);
      expect(item.searchText.length, item.id).toBeGreaterThan(0);
    }
  });

  it('每个英雄都有技能与基础属性', () => {
    for (const hero of heroes) {
      expect(hero.officialSkill?.name, hero.id).toBeTruthy();
      expect(hero.officialSkill?.enhancements?.length, hero.id).toBe(3);
      expect(hero.rawBaseStats?.hp, hero.id).toBeGreaterThan(0);
    }
  });

  it('每个棋手都有唯一头像、唯一竖版立绘与本地双图', () => {
    const avatars = new Set<string>();
    const posters = new Set<string>();
    for (const player of players) {
      expect(player.avatar, player.id).toMatch(/^https?:\/\//);
      expect(player.poster, player.id).toMatch(/^https?:\/\//);
      expect(player.localPoster, player.id).toMatch(/^\/images\/s1\/player\/.*-portrait\.webp$/);
      avatars.add(player.avatar!);
      posters.add(player.poster!);
    }
    expect(avatars.size).toBe(players.length);
    expect(posters.size).toBe(players.length);
  });
});


describe('多赛季数据', () => {
  it('至少加载一个赛季，默认赛季有效', () => {
    expect(seasons.length).toBeGreaterThanOrEqual(1);
    expect(defaultSeason.meta.id).toBe('s1');
    expect(getSeason('s1').meta.id).toBe('s1');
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

describe('公告修订层', () => {
  const card = (playerName: string, cardId: number) => {
    const player = players.find((entry) => entry.name === playerName);
    return player?.cards?.find((entry) => Number(entry.id) === cardId);
  };

  it('嬴律「并购红利」采用 v1.11.1 文案', () => {
    const target = card('嬴律', 94352);
    expect(target?.description).toContain('单回合内合成第4次');
    expect(target?.sourceUpdate?.id).toBe('18956191');
    expect(statusLabel(itemById.get('player-43')!)).toBe('当前收录');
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
    const sunbin = itemById.get('hero-sunbin');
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
