import { Outlet } from 'react-router-dom';
import { AppBackground } from './AppBackground';
import { Footer } from './Footer';
import { Header } from './Header';
import { MobileNav } from './MobileNav';

export function Layout() {
  return (
    <div className="app-shell app-shell--app">
      <AppBackground />
      <Header />
      <main className="page">
        <Outlet />
      </main>
      <Footer />
      <MobileNav />
    </div>
  );
}
