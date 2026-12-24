import React, { useEffect, useState } from 'react';
import Storefront from './pages/Storefront';
import AdminStudio from './pages/AdminStudio';
import TrackOrder from './pages/TrackOrder';

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigate(to) {
    if (window.location.pathname + window.location.search !== to) {
      window.history.pushState({}, '', to);
      setPathname(to.split('?')[0]);
      window.scrollTo(0, 0);
    }
  }

  function navigateTrackOrder(orderId = '', phone = '') {
    const params = new URLSearchParams();
    if (orderId) params.set('orderId', orderId);
    if (phone) params.set('phone', phone);
    const qs = params.toString() ? `?${params.toString()}` : '';
    navigate(`/track-order${qs}`);
  }

  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  const isTrack =
    pathname === '/track-order' ||
    pathname.startsWith('/track-order/') ||
    pathname === '/track';

  if (isAdmin) {
    return <AdminStudio onNavigateStorefront={() => navigate('/')} />;
  }
  if (isTrack) {
    return <TrackOrder onNavigateStorefront={() => navigate('/')} />;
  }
  return (
    <Storefront
      onNavigateAdmin={() => navigate('/admin')}
      onNavigateTrackOrder={navigateTrackOrder}
    />
  );
}
