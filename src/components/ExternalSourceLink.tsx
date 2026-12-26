import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { isToyHosted } from '../lib/toySdk';

interface ExternalSourceLinkProps {
  href: string;
  children: ReactNode;
  toyContent?: ReactNode;
  className?: string;
  icon?: ReactNode;
  iconSize?: number;
}

/**
 * External sources remain real links on the standalone website, but become
 * non-interactive source citations inside Bilibili Toy, where B站 disallows
 * outbound links. The Toy review sandbox blocks external navigation, so we
 * render static labels instead of anchors there.
 */
export function ExternalSourceLink({
  href,
  children,
  toyContent,
  className,
  icon,
  iconSize = 12,
}: ExternalSourceLinkProps) {
  const classes = ['external-source-link', className].filter(Boolean).join(' ');

  if (isToyHosted()) {
    return (
      <span
        className={`${classes} is-toy-readonly`}
        title="站外来源，在 B站 Toy 内不可跳转"
      >
        {toyContent ?? children}
      </span>
    );
  }

  return (
    <a href={href} target="_blank" rel="noreferrer" className={classes}>
      {children}
      {icon !== undefined ? icon : <ExternalLink size={iconSize} aria-hidden="true" />}
    </a>
  );
}
