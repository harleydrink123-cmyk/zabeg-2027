import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';

export function NotFoundPage() {
  return (
    <div className="page-wrap">
      <EmptyState
        emoji="🧭"
        title="Страница не найдена"
        text="Кажется, эта дорожка ведёт в никуда. Вернитесь на старт."
        action={<Link to="/" className="btn btn--primary">На главную</Link>}
      />
    </div>
  );
}
