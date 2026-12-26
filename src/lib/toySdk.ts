export interface ToySafeArea {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ToyContainerState {
  deviceType: 'phone' | 'tablet' | 'desktop' | 'unknown';
  viewport: { width: number; height: number };
  safeArea: ToySafeArea;
  orientation: 'portrait' | 'landscape';
  immersive: boolean;
  changedFields: string[];
}

export interface ToyQrCodeResult {
  base64: string;
  url: string;
}

export interface ToyInputSafetyRequest {
  text: string;
  scene?: string;
}

export interface ToyInputSafetyResponse {
  passed: boolean;
  status: 'ok' | 'rejected' | 'unavailable' | string;
}

export type ToyInputSafetyOutcome =
  | { status: 'ok'; passed: true }
  | { status: 'skipped'; passed: true }
  | {
      status: 'rejected' | 'unavailable' | 'rate_limited' | 'not_logged_in';
      passed: false;
    };

export interface ToySdkError {
  type?: string;
  code?: number | string;
  message?: string;
}

export interface ToyGlobal {
  isSupport(ability: string): Promise<boolean>;
  share(req: { path: string }): Promise<void>;
  getQrCode(req?: { path?: string; size?: number }): Promise<ToyQrCodeResult>;
  saveImageToAlbum(req: {
    url?: string;
    base64Data?: string;
    hintMsg?: string;
  }): Promise<{ localPath: string }>;
  getCloudStorage(keys?: string[]): Promise<Record<string, string>>;
  setCloudStorage(items: Record<string, string>): Promise<void>;
  removeCloudStorage(keys: string[]): Promise<void>;
  getContainerState(): Promise<ToyContainerState>;
  onContainerChange(listener: (state: ToyContainerState) => void): () => void;
  onPageClose(listener: () => void): () => void;
  checkInputSafety?(req: ToyInputSafetyRequest): Promise<ToyInputSafetyResponse>;
}

declare global {
  interface Window {
    toy?: ToyGlobal;
  }
}

export const TOY_RATE_LIMIT_CODE = 307044;

const TOY_HOSTNAME_PATTERN = /(^|\.)bilibili\.com$/i;

export function isToyHosted(
  hostname = typeof window !== 'undefined' ? window.location.hostname : '',
): boolean {
  return TOY_HOSTNAME_PATTERN.test(hostname);
}

export function getToySdk(): ToyGlobal | null {
  if (typeof window === 'undefined') return null;
  const sdk = window.toy;
  if (!sdk || typeof sdk.isSupport !== 'function') return null;
  return sdk;
}

export async function isToyAbilitySupported(ability: string): Promise<boolean> {
  const sdk = getToySdk();
  if (!sdk) return false;
  try {
    return Boolean(await sdk.isSupport(ability));
  } catch {
    return false;
  }
}

export function isToyRateLimitError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as ToySdkError;
  return record.type === 'http_error' && Number(record.code) === TOY_RATE_LIMIT_CODE;
}

export function normalizeToyInputSafetyResponse(response: unknown): ToyInputSafetyOutcome {
  if (response && typeof response === 'object') {
    const { passed, status } = response as Partial<ToyInputSafetyResponse>;
    if (passed === true && status === 'ok') {
      return { status: 'ok', passed: true };
    }
    if (status === 'rejected') {
      return { status: 'rejected', passed: false };
    }
  }
  return { status: 'unavailable', passed: false };
}

export function classifyToyInputSafetyError(error: unknown): ToyInputSafetyOutcome {
  if (isToyRateLimitError(error)) {
    return { status: 'rate_limited', passed: false };
  }
  if (error && typeof error === 'object' && (error as ToySdkError).type === 'not_logged_in') {
    return { status: 'not_logged_in', passed: false };
  }
  return { status: 'unavailable', passed: false };
}

export function toyInputSafetyMessage(outcome: ToyInputSafetyOutcome): string | null {
  if (outcome.passed) return null;
  if (outcome.status === 'rejected') {
    return '这个搜索词无法使用，请换一个关键词试试。';
  }
  if (outcome.status === 'rate_limited') {
    return '操作过于频繁，请稍后再试。';
  }
  if (outcome.status === 'not_logged_in') {
    return '请先登录哔哩哔哩后再使用搜索。';
  }
  return '暂时无法验证搜索内容，请稍后再试。';
}

/**
 * Checks search input only when the page is running inside a Bilibili Toy and
 * the host supports `checkInputSafety`. An unsupported older host is skipped so
 * search still degrades gracefully; a supported host fails closed on errors.
 */
export async function checkToyInputSafety(
  text: string,
  scene: 'global_search' | 'catalog_search',
): Promise<ToyInputSafetyOutcome> {
  const normalizedText = text.trim();
  if (!normalizedText || !isToyHosted()) {
    return { status: 'skipped', passed: true };
  }
  const sdk = getToySdk();
  if (!sdk || typeof sdk.checkInputSafety !== 'function') {
    return { status: 'skipped', passed: true };
  }
  if (!(await isToyAbilitySupported('checkInputSafety'))) {
    return { status: 'skipped', passed: true };
  }
  try {
    const response = await sdk.checkInputSafety({ text: normalizedText, scene });
    return normalizeToyInputSafetyResponse(response);
  } catch (error) {
    return classifyToyInputSafetyError(error);
  }
}

export function isSafeToyRelativePath(path: string): boolean {
  if (!path) return true;
  if (path.startsWith('/') || path.startsWith('\\')) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(path)) return false;
  if (path.includes('..')) return false;
  return true;
}

function applySafeAreaCssVars(safeArea: ToySafeArea) {
  const root = document.documentElement;
  const clampPx = (value: number) => `${Math.max(0, Math.round(Number.isFinite(value) ? value : 0))}px`;
  root.style.setProperty('--toy-safe-top', clampPx(safeArea.top));
  root.style.setProperty('--toy-safe-right', clampPx(safeArea.right));
  root.style.setProperty('--toy-safe-bottom', clampPx(safeArea.bottom));
  root.style.setProperty('--toy-safe-left', clampPx(safeArea.left));
}

/**
 * Adapts layout safe areas using Toy SDK `getContainerState` +
 * `onContainerChange`. On supported App hosts the reported top inset already
 * includes the top-right capsule, so no separate capsule clearance is added.
 * Gracefully no-ops outside a Bilibili Toy / App environment.
 */
export function initToyContainerAdaptation(): () => void {
  let disposed = false;
  let unsubscribe: (() => void) | null = null;

  const setup = async () => {
    if (!isToyHosted()) return;
    const sdk = getToySdk();
    if (!sdk) return;

    const [canGet, canListen] = await Promise.all([
      isToyAbilitySupported('getContainerState'),
      isToyAbilitySupported('onContainerChange'),
    ]);
    if (disposed || (!canGet && !canListen)) return;

    document.documentElement.dataset.toyApp = 'true';

    if (canGet) {
      try {
        const state = await sdk.getContainerState();
        if (!disposed && state?.safeArea) {
          applySafeAreaCssVars(state.safeArea);
        }
      } catch {
        // Ignore unsupported / non-App environment errors
      }
    }

    if (canListen && !disposed) {
      try {
        unsubscribe = sdk.onContainerChange((next) => {
          if (!disposed && next?.safeArea) {
            applySafeAreaCssVars(next.safeArea);
          }
        });
      } catch {
        unsubscribe = null;
      }
    }
  };

  void setup();

  return () => {
    disposed = true;
    unsubscribe?.();
    delete document.documentElement.dataset.toyApp;
    document.documentElement.style.removeProperty('--toy-safe-top');
    document.documentElement.style.removeProperty('--toy-safe-right');
    document.documentElement.style.removeProperty('--toy-safe-bottom');
    document.documentElement.style.removeProperty('--toy-safe-left');
  };
}

export async function shareToyPage(path: string): Promise<boolean> {
  if (!isSafeToyRelativePath(path)) return false;
  const sdk = getToySdk();
  if (!sdk || !(await isToyAbilitySupported('share'))) return false;
  await sdk.share({ path });
  return true;
}

export async function getToyQrCode(path: string, size = 320): Promise<ToyQrCodeResult | null> {
  if (!isSafeToyRelativePath(path)) return null;
  const sdk = getToySdk();
  if (!sdk || !(await isToyAbilitySupported('getQrCode'))) return null;
  const clampedSize = Math.min(1024, Math.max(80, Math.round(size)));
  return await sdk.getQrCode({ path, size: clampedSize });
}

export async function saveToyImageToAlbum(
  base64Data: string,
  hintMsg = '需要相册权限以保存万象棋谱二维码',
): Promise<boolean> {
  const sdk = getToySdk();
  if (!sdk || !(await isToyAbilitySupported('saveImageToAlbum'))) return false;
  await sdk.saveImageToAlbum({ base64Data, hintMsg });
  return true;
}

export async function readToyCloudValue(key: string): Promise<string | null> {
  const sdk = getToySdk();
  if (!sdk || !(await isToyAbilitySupported('getCloudStorage'))) return null;
  const record = await sdk.getCloudStorage([key]);
  return typeof record?.[key] === 'string' ? record[key] : null;
}

export async function writeToyCloudValue(key: string, value: string): Promise<boolean> {
  const sdk = getToySdk();
  if (!sdk || !(await isToyAbilitySupported('setCloudStorage'))) return false;
  await sdk.setCloudStorage({ [key]: value });
  return true;
}

export async function removeToyCloudValue(key: string): Promise<boolean> {
  const sdk = getToySdk();
  if (!sdk || !(await isToyAbilitySupported('removeCloudStorage'))) return false;
  await sdk.removeCloudStorage([key]);
  return true;
}
