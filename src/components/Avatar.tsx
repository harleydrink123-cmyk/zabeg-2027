import { useEffect, useState, type CSSProperties } from 'react';
import { cn, getInitials } from '../lib/format';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

interface AvatarProps {
  name: string;
  photoUrl?: string | null;
  size?: AvatarSize;
  ring?: boolean;
  className?: string;
}

const GRADIENTS: Array<[string, string]> = [
  ['#ffb347', '#ff6b35'],
  ['#4cc9f0', '#3a86ff'],
  ['#8bd450', '#2f9e6e'],
  ['#ff8fab', '#d6336c'],
  ['#b392f0', '#6c5ce7'],
  ['#ffd166', '#f4a261'],
  ['#5eead4', '#0891b2'],
  ['#f9a8d4', '#a855f7'],
];

function pickGradient(name: string): [string, string] {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % 9973;
  }
  return GRADIENTS[hash % GRADIENTS.length];
}

export function Avatar({
  name,
  photoUrl,
  size = 'md',
  ring = false,
  className,
}: AvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photoUrl]);

  const showImage = Boolean(photoUrl) && !failed;
  const [from, to] = pickGradient(name || '?');
  const style = {
    '--avatar-from': from,
    '--avatar-to': to,
  } as CSSProperties;

  return (
    <span
      className={cn('avatar', `avatar--${size}`, ring && 'avatar--ring', className)}
      style={style}
      aria-hidden="true"
    >
      {showImage ? (
        <img
          src={photoUrl ?? ''}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="avatar__initials">{getInitials(name)}</span>
      )}
    </span>
  );
}
