import { useCountdown } from '../hooks/useCountdown';
import { cn } from '../lib/format';

export function Countdown({
  target,
  compact = false,
  className,
}: {
  target: string;
  compact?: boolean;
  className?: string;
}) {
  const value = useCountdown(target);
  if (value.isFinished) {
    return (
      <div className={cn('countdown countdown--finished', className)}>
        <span className="countdown__label">Финал</span>
        <strong>Время подводить итоги!</strong>
      </div>
    );
  }
  if (compact) {
    return (
      <span className={cn('countdown countdown--compact', className)}>
        <span className="countdown__dot" />
        До финала: <strong>{value.days} дн.</strong> {value.hours} ч.
      </span>
    );
  }
  const cells = [
    { value: value.days, label: value.days === 1 ? 'день' : value.days >= 2 && value.days <= 4 ? 'дня' : 'дней' },
    { value: value.hours, label: 'часов' },
    { value: value.minutes, label: 'минут' },
    { value: value.seconds, label: 'секунд' },
  ];
  return (
    <div className={cn('countdown', className)} aria-label="До финала забега">
      <span className="countdown__label">До финала</span>
      <div className="countdown__cells">
        {cells.map((cell) => (
          <div className="countdown__cell" key={cell.label}>
            <strong>{String(cell.value).padStart(2, '0')}</strong>
            <small>{cell.label}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
