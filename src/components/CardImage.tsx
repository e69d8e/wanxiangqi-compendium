import { useEffect, useState } from 'react';
import type { CatalogItem } from '../types';

interface Props {
  item: CatalogItem;
  className?: string;
  eager?: boolean;
  full?: boolean;
  decorative?: boolean;
  priority?: 'high' | 'low';
}

function resolveLocalAsset(src: string | undefined): string {
  if (!src) return '';
  if (!src.startsWith('/') || src.startsWith('//')) return src;
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${src.slice(1)}`;
}

// 远程兜底图必须是绝对地址：S2 数据集的图片字段是来源站根相对路径（/datasets/…），
// 直接使用会在本站域名下 404，因此只接受 http(s) 绝对地址，缺失时回退到本地图片或占位。
function resolveRemoteAsset(src: string | undefined): string {
  return src && /^https?:\/\//.test(src) ? src : '';
}

export function CardImage({
  item,
  className = '',
  eager = false,
  full = false,
  decorative = false,
  priority,
}: Props) {
  const localSrc = resolveLocalAsset(item.localImage);
  const localPosterSrc = resolveLocalAsset(item.localPoster);
  const candidates = (
    full
      ? [localPosterSrc, resolveRemoteAsset(item.image), resolveRemoteAsset(item.poster), localSrc]
      : [localSrc, resolveRemoteAsset(item.image), resolveRemoteAsset(item.avatar)]
  ).filter((value, index, list): value is string => Boolean(value) && list.indexOf(value) === index);

  const primarySrc = candidates[0] ?? '';
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setAttempt(0);
  }, [primarySrc, item.id]);

  const src = candidates[attempt];
  if (!src) {
    return (
      <div
        className={`image-fallback ${className}`}
        aria-hidden={decorative ? 'true' : undefined}
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : `${item.name}暂无图像`}
      >
        <span aria-hidden="true">{item.name.slice(0, 1)}</span>
      </div>
    );
  }

  // Reserve explicit aspect-ratio dimensions to prevent CLS
  // S2 棋手的主图（portrait）是 900×900 透明方图，按方图预留尺寸；其余棋手沿用 3:4 立绘。
  const isPortrait = full && item.kind === 'player' && !item.portrait;
  const width = isPortrait ? 300 : full ? 320 : 160;
  const height = isPortrait ? 400 : width;
  // Never combine fetchPriority="high" with loading="lazy"
  const loading = priority === 'high' || eager ? 'eager' : 'lazy';

  return (
    <img
      className={className}
      src={src}
      alt={decorative ? '' : item.name}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      fetchPriority={priority}
      onError={() => setAttempt((current) => current + 1)}
    />
  );
}
