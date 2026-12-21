import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Footer, Header, ToastBanner } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { WorkshopProfilePage } from './pages/WorkshopProfilePage';
import { VillageMapPage } from './pages/VillageMapPage';
import { NewsEventsPage } from './pages/NewsEventsPage';
import { RoleSelectionPage } from './pages/RoleSelectionPage';
import { RegisterBuyerPage } from './pages/RegisterBuyerPage';
import { LoginPage } from './pages/LoginPage';
import { TraceabilityPage } from './pages/TraceabilityPage';
import { BuyerPortalPage } from './pages/BuyerPortalPage';
import { ArtisanPortalPage } from './pages/ArtisanPortalPage';
import { AdminPortalPage } from './pages/AdminPortalPage';
import { NotificationsPage } from './pages/NotificationsPage';

const AUTH_ROUTES = new Set([
  '/chon-vai-tro',
  '/dang-ky',
  '/dang-nhap/buyer',
  '/dang-nhap/artisan',
  '/dang-nhap/admin',
]);

const AppRouter: React.FC = () => {
  const { route } = useApp();

  if (AUTH_ROUTES.has(route.path)) {
    return (
      <>
        {route.path === '/chon-vai-tro' && <RoleSelectionPage />}
        {route.path === '/dang-ky' && <RegisterBuyerPage />}
        {route.path === '/dang-nhap/buyer' && <LoginPage role="buyer" />}
        {route.path === '/dang-nhap/artisan' && <LoginPage role="artisan" />}
        {route.path === '/dang-nhap/admin' && <LoginPage role="admin" />}
        <ToastBanner />
      </>
    );
  }

  const hideFooter = route.path === '/ban-do';

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Header />
      {route.path === '/' && <HomePage />}
      {route.path === '/san-pham' && <CatalogPage />}
      {route.path === '/san-pham/chi-tiet' && <ProductDetailPage />}
      {route.path === '/xuong-lua' && <WorkshopProfilePage />}
      {route.path === '/ban-do' && <VillageMapPage />}
      {route.path === '/tin-tuc' && <NewsEventsPage />}
      {route.path === '/truy-xuat' && <TraceabilityPage />}
      {route.path === '/buyer/bao-gia' && <BuyerPortalPage />}
      {route.path === '/artisan' && <ArtisanPortalPage />}
      {route.path === '/admin' && <AdminPortalPage />}
      {route.path === '/thong-bao' && <NotificationsPage />}
      {!hideFooter && <Footer />}
      <ToastBanner />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
