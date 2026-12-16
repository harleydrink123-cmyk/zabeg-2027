import { LogoMark } from './Logo';

export function LoadingScreen({ label = 'Зажигаем огни стадиона…' }: { label?: string }) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loading-screen__mark">
        <LogoMark size={58} />
        <span className="loading-screen__track" />
      </div>
      <p>{label}</p>
    </div>
  );
}

export function PageLoader({ label = 'Загружаем…' }: { label?: string }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <span className="page-loader__spinner" />
      <span>{label}</span>
    </div>
  );
}
