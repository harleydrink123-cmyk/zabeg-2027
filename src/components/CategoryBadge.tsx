import type { CSSProperties } from 'react';
import { CATEGORY_MAP } from '../data/categories';
import { cn } from '../lib/format';
import type { CategoryId } from '../types';

export function CategoryBadge({
  category,
  size = 'md',
  className,
}: {
  category: CategoryId;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const info = CATEGORY_MAP[category];
  return (
    <span
      className={cn('cat-badge', `cat-badge--${size}`, className)}
      style={{ '--cat-color': info.color } as CSSProperties}
    >
      <span aria-hidden="true">{info.emoji}</span>
      {info.label}
    </span>
  );
}
