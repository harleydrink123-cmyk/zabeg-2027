import { cn } from '../lib/format';

export function LogoMark({ size = 42, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn('logo-mark', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" width={size} height={size} fill="none">
        <defs>
          <linearGradient id="logo-grad" x1="8" y1="6" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffd166" />
            <stop offset="1" stopColor="#ff6b35" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="46" height="46" rx="14" fill="#0a2328" stroke="rgba(255,209,102,.35)" />
        <path d="M8 35h32" stroke="rgba(120,222,210,.45)" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="3 4" />
        <circle cx="30" cy="13" r="4.4" fill="url(#logo-grad)" />
        <path d="M26 20.5 19 26l4 4.5-6 5.5" stroke="#ffd166" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m26 20.5 8 3.5-3.2 6.5" stroke="#ffd166" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('logo', compact && 'logo--compact', className)}>
      <LogoMark size={compact ? 34 : 42} />
      <span className="logo__text">
        <strong>Забег 2027</strong>
        {!compact && <small>год личных рекордов</small>}
      </span>
    </span>
  );
}
