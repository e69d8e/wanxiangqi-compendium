import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { ExternalSourceLink } from '../src/components/ExternalSourceLink';
import {
  checkToyInputSafety,
  classifyToyInputSafetyError,
  isSafeToyRelativePath,
  isToyHosted,
  isToyRateLimitError,
  normalizeToyInputSafetyResponse,
  TOY_RATE_LIMIT_CODE,
  toyInputSafetyMessage,
  type ToyGlobal,
} from '../src/lib/toySdk';
import {
  parseFavoritePayload,
  serializeFavoritePayload,
  utf8ByteLength,
} from '../src/lib/useFavorites';

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

function installToyWindow(sdk?: Partial<ToyGlobal>, hostname = 'www.bilibili.com') {
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: {
      location: { hostname, protocol: 'https:' },
      toy: sdk,
    },
  });
}

describe('Toy SDK 辅助与云收藏校验', () => {
  it('校验相对分享路径，拒绝绝对路径与父目录越界', () => {
    expect(isSafeToyRelativePath('index.html')).toBe(true);
    expect(isSafeToyRelativePath('index.html?view=heroes&season=s1&item=hero-sunbin')).toBe(true);
    expect(isSafeToyRelativePath('/index.html')).toBe(false);
    expect(isSafeToyRelativePath('../other-toy/index.html')).toBe(false);
    expect(isSafeToyRelativePath('https://www.bilibili.com/toy/x/index.html')).toBe(false);
  });

  it('准确识别 307044 频率限制错误', () => {
    expect(isToyRateLimitError({ type: 'http_error', code: TOY_RATE_LIMIT_CODE })).toBe(true);
    expect(isToyRateLimitError({ type: 'http_error', code: '307044' })).toBe(true);
    expect(isToyRateLimitError({ type: 'http_error', code: 500 })).toBe(false);
    expect(isToyRateLimitError({ type: 'not_logged_in', code: 307044 })).toBe(false);
    expect(isToyRateLimitError(null)).toBe(false);
  });

  it('云收藏序列化严格受控在 1024 字节以内并自动去重', () => {
    expect(parseFavoritePayload('["hero-sunbin","hero-yao","hero-sunbin",123,""]')).toEqual([
      'hero-sunbin',
      'hero-yao',
    ]);
    expect(parseFavoritePayload('not-json')).toEqual([]);

    const compact = serializeFavoritePayload(['hero-sunbin', 'hero-yao']);
    expect(compact).toBe('["hero-sunbin","hero-yao"]');
    expect(utf8ByteLength(compact!)).toBeLessThanOrEqual(1024);

    const tooMany = Array.from({ length: 120 }, (_, i) => `talent-long-id-${i}`);
    expect(serializeFavoritePayload(tooMany)).toBeNull();
  });

  it('仅在 B站 Toy 域名启用 Toy 环境判断', () => {
    expect(isToyHosted('www.bilibili.com')).toBe(true);
    expect(isToyHosted('bilibili.com')).toBe(true);
    expect(isToyHosted('toy.bilibili.com')).toBe(true);
    expect(isToyHosted('evilbilibili.com')).toBe(false);
    expect(isToyHosted('bilibili.com.evil.example')).toBe(false);
    expect(isToyHosted('localhost')).toBe(false);
    expect(isToyHosted()).toBe(false);

    installToyWindow(undefined);
    expect(isToyHosted()).toBe(true);
  });

  it('按官方契约归一化 checkInputSafety 响应', () => {
    expect(normalizeToyInputSafetyResponse({ passed: true, status: 'ok' })).toEqual({
      status: 'ok',
      passed: true,
    });
    expect(normalizeToyInputSafetyResponse({ passed: false, status: 'rejected' })).toEqual({
      status: 'rejected',
      passed: false,
    });
    expect(normalizeToyInputSafetyResponse({ passed: true, status: 'unavailable' })).toEqual({
      status: 'unavailable',
      passed: false,
    });
    expect(normalizeToyInputSafetyResponse({ passed: true, status: 'ok'.toUpperCase() })).toEqual({
      status: 'unavailable',
      passed: false,
    });
    expect(normalizeToyInputSafetyResponse(null)).toEqual({
      status: 'unavailable',
      passed: false,
    });
  });

  it('区分限流、未登录与普通校验错误并给出对应提示', () => {
    expect(classifyToyInputSafetyError({ type: 'http_error', code: 307044 })).toEqual({
      status: 'rate_limited',
      passed: false,
    });
    expect(classifyToyInputSafetyError({ type: 'not_logged_in' })).toEqual({
      status: 'not_logged_in',
      passed: false,
    });
    expect(classifyToyInputSafetyError(new Error('network'))).toEqual({
      status: 'unavailable',
      passed: false,
    });

    expect(toyInputSafetyMessage({ status: 'ok', passed: true })).toBeNull();
    expect(toyInputSafetyMessage({ status: 'rejected', passed: false })).toContain('搜索词');
    expect(toyInputSafetyMessage({ status: 'rate_limited', passed: false })).toContain('频繁');
    expect(toyInputSafetyMessage({ status: 'not_logged_in', passed: false })).toContain('登录');
    expect(toyInputSafetyMessage({ status: 'unavailable', passed: false })).toContain('暂时无法验证');
  });

  it('非 Toy 站点或旧版宿主跳过校验，不阻塞原搜索', async () => {
    await expect(checkToyInputSafety('孙膑', 'global_search')).resolves.toEqual({
      status: 'skipped',
      passed: true,
    });

    let called = false;
    installToyWindow({
      isSupport: async () => false,
      checkInputSafety: async () => {
        called = true;
        return { passed: true, status: 'ok' };
      },
    });
    await expect(checkToyInputSafety('孙膑', 'catalog_search')).resolves.toEqual({
      status: 'skipped',
      passed: true,
    });
    expect(called).toBe(false);
  });

  it('Toy 内提交文本前调用 checkInputSafety，透传裁剪后的文本与场景', async () => {
    let seen: { text?: string; scene?: string } | undefined;
    installToyWindow({
      isSupport: async (ability) => {
        return ability === 'checkInputSafety';
      },
      checkInputSafety: async (req) => {
        seen = req;
        return { passed: true, status: 'ok' };
      },
    });

    await expect(checkToyInputSafety('  孙膑  ', 'catalog_search')).resolves.toEqual({
      status: 'ok',
      passed: true,
    });
    expect(seen).toEqual({ text: '孙膑', scene: 'catalog_search' });
  });

  it('Toy 校验被拒绝或 SDK 异常时保持失败关闭', async () => {
    installToyWindow({
      isSupport: async () => true,
      checkInputSafety: async () => ({ passed: false, status: 'rejected' }),
    });
    await expect(checkToyInputSafety('违规词', 'global_search')).resolves.toEqual({
      status: 'rejected',
      passed: false,
    });

    installToyWindow({
      isSupport: async () => true,
      checkInputSafety: async () => {
        throw { type: 'http_error', code: 307044 };
      },
    });
    await expect(checkToyInputSafety('测试', 'global_search')).resolves.toEqual({
      status: 'rate_limited',
      passed: false,
    });
  });

  it('站外来源在普通站点保持新窗口链接，在 Toy 内降级为不可点击文本', () => {
    const normal = renderToStaticMarkup(
      createElement(ExternalSourceLink, {
        href: 'https://wxq.qq.com/',
        icon: null,
        children: '游戏官网',
      }),
    );
    expect(normal).toContain('<a href="https://wxq.qq.com/" target="_blank" rel="noreferrer"');
    expect(normal).toContain('游戏官网');

    installToyWindow(undefined);
    const toy = renderToStaticMarkup(
      createElement(ExternalSourceLink, {
        href: 'https://wxq.qq.com/cp/a20260707sfgw/newsdetail.html?newsid=18986068&tab=2',
        icon: null,
        toyContent: '官方公告 18986068',
        children: '查看官方公告 18986068',
      }),
    );
    expect(toy).toContain('<span');
    expect(toy).toContain('is-toy-readonly');
    expect(toy).toContain('官方公告 18986068');
    expect(toy).not.toContain('查看官方公告');
    expect(toy).not.toContain('<a');
    expect(toy).not.toContain('href=');
  });
});
