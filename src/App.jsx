import React, { useEffect, useState } from 'react';
import Storefront from './pages/Storefront';
import AdminStudio from './pages/AdminStudio';

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigate(to) {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
      setPathname(to);
      window.scrollTo(0, 0);
    }
  }

  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');

  return isAdmin ? (
    <AdminStudio onNavigateStorefront={() => navigate('/')} />
  ) : (
    <Storefront onNavigateAdmin={() => navigate('/admin')} />
  );
}
