import type { ReactNode } from 'react';

export function EmptyState({
  emoji = '🏃',
  title,
  text,
  action,
}: {
  emoji?: string;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-state__emoji" aria-hidden="true">
        {emoji}
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  );
}
