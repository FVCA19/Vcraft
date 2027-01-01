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
import { ProfilePage } from './pages/ProfilePage';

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
    return <NotFound />;
  }
  if (route.path === '/xuong-lua' && route.workshopId && workshops.length === 0) {
    return <main className="flex-1 p-8" role="status">Đang tìm xưởng...</main>;
  }
  if (route.path === '/xuong-lua' && route.workshopId && !workshops.some((item) => item.id === route.workshopId)) {
    return <NotFound />;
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
      {route.path === '/ho-so' && <ProfilePage />}
      {route.path === '/khong-tim-thay' && <NotFound />}
      {!hideFooter && <Footer />}
      <ToastBanner />
    </div>
  );
};

const NotFound: React.FC = () => {
  const { navigate } = useApp();
  return <main className="flex-1 max-w-xl mx-auto px-6 py-24 text-center grid gap-4 content-center"><h1 className="font-display text-headline-lg text-primary">Không tìm thấy trang</h1><p className="text-on-surface-muted">Đường dẫn này không tồn tại hoặc nội dung đã được gỡ.</p><button type="button" onClick={() => navigate('/')} className="justify-self-center rounded-full bg-accent px-6 py-3 text-on-accent">Về trang chủ</button></main>;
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
