import React from 'react';
import { BrowserRouter, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Footer, Header, ToastBanner } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { WorkshopProfilePage } from './pages/WorkshopProfilePage';
import { WorkshopDirectoryPage } from './pages/WorkshopDirectoryPage';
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
  const { route, user, products, workshops, publicLoading, publicError } = useApp();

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

  if (publicLoading && ['/', '/san-pham', '/san-pham/chi-tiet'].includes(route.path)) {
    return <main className="flex-1 p-8" role="status">Đang tải dữ liệu...</main>;
  }
  if (publicError && ['/', '/san-pham', '/san-pham/chi-tiet'].includes(route.path)) {
    return <main className="flex-1 p-8" role="alert">{publicError}</main>;
  }
  if (route.path === '/san-pham/chi-tiet' && products.length === 0) {
    return <main className="flex-1 p-8" role="status">Đang tìm sản phẩm...</main>;
  }
  if (route.path === '/san-pham/chi-tiet' && route.productId && !products.some((item) => item.id === route.productId)) {
    return <main className="flex-1 p-8" role="status">Không tìm thấy sản phẩm.</main>;
  }
  if (route.path === '/xuong-lua' && route.workshopId && workshops.length === 0) {
    return <main className="flex-1 p-8" role="status">Đang tìm xưởng...</main>;
  }
  if (route.path === '/xuong-lua' && route.workshopId && !workshops.some((item) => item.id === route.workshopId)) {
    return <main className="flex-1 p-8" role="status">Không tìm thấy xưởng.</main>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Header />
      {route.path === '/' && <HomePage />}
      {route.path === '/san-pham' && <CatalogPage />}
      {route.path === '/san-pham/chi-tiet' && <ProductDetailPage />}
      {route.path === '/xuong-lua' && (route.workshopId ? <WorkshopProfilePage /> : <WorkshopDirectoryPage />)}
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
