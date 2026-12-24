import React from 'react';
import { BrowserRouter, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Footer, Header, ToastBanner } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { WorkshopProfilePage } from './pages/WorkshopProfilePage';
import { VillageMapPage } from './pages/VillageMapPage';
import { NewsEventsPage } from './pages/NewsEventsPage';
import { NewsDetailPage } from './pages/NewsDetailPage';
import { RegisterBuyerPage } from './pages/RegisterBuyerPage';
import { LoginPage } from './pages/LoginPage';
import { TraceabilityPage } from './pages/TraceabilityPage';
import { BuyerPortalPage } from './pages/BuyerPortalPage';
import { QuoteDetailPage } from './pages/QuoteDetailPage';
import { ArtisanPortalPage } from './pages/ArtisanPortalPage';
import { AdminPortalPage } from './pages/AdminPortalPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';

const AUTH_ROUTES = new Set([
  '/dang-ky',
  '/dang-nhap',
  '/doi-mat-khau',
]);

const AppRouter: React.FC = () => {
  const { route, user } = useApp();

  if (user?.mustChangePassword && route.path !== '/doi-mat-khau') return <Navigate to="/doi-mat-khau" replace />;

  if (AUTH_ROUTES.has(route.path)) {
    return (
      <>
        {route.path === '/dang-ky' && <RegisterBuyerPage />}
        {route.path === '/dang-nhap' && <LoginPage />}
        {route.path === '/doi-mat-khau' && <ChangePasswordPage />}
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
      {route.path === '/tin-tuc/chi-tiet' && <NewsDetailPage />}
      {route.path === '/truy-xuat' && <TraceabilityPage />}
      {route.path === '/buyer/bao-gia' && <BuyerPortalPage />}
      {route.path === '/buyer/bao-gia/chi-tiet' && <QuoteDetailPage />}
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
    <BrowserRouter>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </BrowserRouter>
  );
}
