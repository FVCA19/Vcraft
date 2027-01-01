import React, { useState } from 'react';
import { Bell, Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { RoutePath } from '../types';

const NAV_ITEMS: { label: string; path: RoutePath; match?: RoutePath[] }[] = [
  { label: 'Trang chủ', path: '/' },
  { label: 'Sản phẩm', path: '/san-pham', match: ['/san-pham', '/san-pham/chi-tiet'] },
  { label: 'Xưởng lụa', path: '/xuong-lua' },
  { label: 'Bản đồ làng nghề', path: '/ban-do' },
  { label: 'Tin tức', path: '/tin-tuc' },
];

export const Header: React.FC = () => {
  const { route, navigate, user, logout, unreadCount } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isNavActive = (item: (typeof NAV_ITEMS)[number]) =>
    item.match ? item.match.includes(route.path) : route.path === item.path;

  const portalPathForUser = (): RoutePath => {
    if (!user) return '/dang-nhap';
    if (user.role === 'artisan') return '/artisan';
    if (user.role === 'admin') return '/admin';
    return '/buyer/bao-gia';
  };

  return (
    <header className="sticky top-0 z-30 bg-raw-silk-ivory/95 backdrop-blur-sm border-b border-soft-silk-sand shrink-0">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-gutter-xl h-16 flex items-center justify-between gap-4 lg:gap-gutter-lg">
        {/* Brand */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-baseline gap-2.5 shrink-0 whitespace-nowrap text-left"
        >
          <span className="font-display text-headline-md font-semibold text-primary">vCraft</span>
          <span className="hidden sm:inline font-body text-body-md text-on-surface-muted border-l border-soft-silk-sand pl-2.5">
            Làng lụa Vạn Phúc
          </span>
        </button>

        {/* Desktop Nav */}
        <nav aria-label="Điều hướng chính" className="hidden lg:flex items-center gap-gutter-xl h-full">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item);
            return (
              <button
                key={item.path}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => navigate(item.path)}
                className={`h-full inline-flex items-center border-b-2 font-label text-label-lg font-medium whitespace-nowrap shrink-0 transition-colors duration-200 ${
                  active
                    ? 'border-accent text-primary'
                    : 'border-transparent text-on-surface-muted hover:text-primary'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Auth Actions */}
        <div className="flex items-center gap-gutter-sm shrink-0">
          {!user ? (
            <>
              <button
                type="button"
                onClick={() => navigate('/dang-nhap')}
                className="px-4 sm:px-5 py-2 rounded-full bg-surface-elevated text-primary border border-soft-silk-sand font-label text-label-lg font-medium whitespace-nowrap shrink-0 hover:bg-champagne-cream transition-colors duration-200"
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => navigate('/dang-ky')}
                className="hidden sm:inline-flex px-6 py-2 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity duration-200 shadow-[0_6px_18px_-4px_var(--color-shadow-accent-35)]"
              >
                Đăng ký
              </button>
            </>
          ) : (
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                aria-label="Thông báo"
                onClick={() => navigate('/thong-bao')}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-elevated border border-soft-silk-sand hover:border-accent text-primary transition-colors duration-200 shrink-0"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-accent text-on-accent font-mono text-[11px] font-medium flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate(portalPathForUser())}
                className="inline-flex items-center gap-2 pl-1.5 pr-3 sm:pr-4 py-1.5 rounded-full bg-champagne-cream border border-soft-silk-sand hover:border-accent text-primary font-label text-label-lg font-medium transition-colors duration-200 whitespace-nowrap shrink-0"
              >
                <span className="w-7 h-7 rounded-full bg-primary text-on-primary text-xs font-medium flex items-center justify-center shrink-0">
                  {user.initials}
                </span>
                <span className="hidden md:inline max-w-[140px] truncate">{user.name}</span>
                <span className="hidden sm:inline text-xs px-2 py-0.5 rounded-full bg-surface-elevated text-on-accent-container border border-soft-silk-sand">
                  {user.label}
                </span>
              </button>
              <button type="button" onClick={() => navigate('/ho-so')} className="hidden sm:inline-flex px-3 py-2 rounded-full border border-soft-silk-sand text-primary font-label text-label-md">Hồ sơ</button>
              <button
                type="button"
                onClick={logout}
                className="hidden sm:inline-flex px-3.5 py-2 rounded-full bg-surface-elevated text-on-surface-muted hover:text-status-rejected border border-soft-silk-sand font-label text-label-md font-medium whitespace-nowrap shrink-0 transition-colors duration-200"
              >
                Đăng xuất
              </button>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            aria-label="Mở menu điều hướng"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-elevated border border-soft-silk-sand text-primary"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Nav */}
      {mobileOpen && (
        <div className="lg:hidden bg-surface-elevated border-b border-soft-silk-sand px-4 py-4 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setMobileOpen(false);
                }}
                className={`text-left px-4 py-2.5 rounded-xl font-label text-label-lg font-medium ${
                  active
                    ? 'bg-primary-container text-primary'
                    : 'text-on-surface-muted hover:bg-champagne-cream hover:text-primary'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {!user ? (
            <button
              type="button"
              onClick={() => {
                navigate('/dang-ky');
                setMobileOpen(false);
              }}
              className="mt-2 px-4 py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium text-center"
            >
              Đăng ký Khách mua sỉ
            </button>
          ) : (
            <div className="grid gap-2">
            <button type="button" onClick={() => { navigate('/ho-so'); setMobileOpen(false); }} className="px-4 py-2.5 rounded-full border border-soft-silk-sand text-primary">Hồ sơ cá nhân</button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                logout();
              }}
              className="mt-2 px-4 py-2.5 rounded-full bg-surface border border-soft-silk-sand text-status-rejected font-label text-label-md font-medium text-center"
            >
              Đăng xuất
            </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export const Footer: React.FC = () => {
  const { navigate } = useApp();

  return (
    <footer className="relative bg-champagne-cream text-on-surface shrink-0">
      <svg
        viewBox="0 0 1440 72"
        preserveAspectRatio="none"
        className="block w-full h-14 bg-surface"
        aria-hidden="true"
      >
        <path
          d="M0,20 C360,72 720,0 1080,44 C1260,64 1370,40 1440,24 L1440,72 L0,72 Z"
          fill="var(--color-primary)"
        />
        <path
          d="M0,34 C360,78 720,14 1080,52 C1260,68 1370,48 1440,36 L1440,72 L0,72 Z"
          fill="var(--color-champagne-cream)"
        />
      </svg>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-gutter-xl py-gutter-xl grid grid-cols-1 md:grid-cols-12 gap-gutter-xl">
        <div className="md:col-span-5 flex flex-col gap-gutter-xs">
          <div className="flex items-baseline gap-2.5 mb-1">
            <span className="font-display text-headline-md font-semibold text-primary">vCraft</span>
            <span className="font-body text-body-md text-on-surface-muted border-l border-soft-silk-sand pl-2.5">
              Làng lụa Vạn Phúc
            </span>
          </div>
          <span className="font-body text-body-md text-on-surface-muted">
            Phố Lụa Vạn Phúc, Quận Hà Đông, Hà Nội
          </span>
          <span className="font-body text-body-md text-on-surface-muted tabular-nums">
            Điện thoại: (024) 3382 4619
          </span>
          <span className="font-body text-body-md text-on-surface-muted">
            Email: lienhe@vcraft-vanphuc.vn
          </span>
          <span className="font-label text-label-md text-on-surface-muted mt-2">
            © 2026 vCraft – Làng lụa Vạn Phúc
          </span>
        </div>

        <div className="md:col-span-4 flex flex-col items-start gap-gutter-xs">
          <span className="font-label text-label-lg font-medium text-primary mb-1">
            Thông tin Liên hệ Làng nghề
          </span>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-body text-body-md text-on-surface-muted hover:text-primary transition-colors"
          >
            Trang chủ
          </button>
          <button
            type="button"
            onClick={() => navigate('/xuong-lua')}
            className="font-body text-body-md text-on-surface-muted hover:text-primary transition-colors"
          >
            Xưởng lụa nghệ nhân
          </button>
          <button
            type="button"
            onClick={() => navigate('/ban-do')}
            className="font-body text-body-md text-on-surface-muted hover:text-primary transition-colors"
          >
            Bản đồ làng nghề
          </button>
          <button
            type="button"
            onClick={() => navigate('/tin-tuc')}
            className="font-body text-body-md text-on-surface-muted hover:text-primary transition-colors"
          >
            Tin tức &amp; Sự kiện
          </button>
        </div>

        <div className="md:col-span-3 flex flex-col items-start gap-gutter-xs">
          <span className="font-label text-label-lg font-medium text-primary mb-1">
            Liên kết nhanh
          </span>
          <button
            type="button"
            onClick={() => navigate('/san-pham')}
            className="font-body text-body-md text-on-surface-muted hover:text-primary transition-colors"
          >
            Danh mục Sỉ B2B
          </button>
          <button
            type="button"
            onClick={() => navigate('/buyer/bao-gia')}
            className="font-body text-body-md text-on-surface-muted hover:text-primary transition-colors"
          >
            Yêu cầu Báo giá Sỉ
          </button>
          <button
            type="button"
            onClick={() => navigate('/dang-nhap')}
            className="font-body text-body-md text-on-surface-muted hover:text-primary transition-colors"
          >
            Cổng Nghệ nhân
          </button>
          <button
            type="button"
            onClick={() => navigate('/truy-xuat')}
            className="font-body text-body-md text-on-surface-muted hover:text-primary transition-colors"
          >
            Truy xuất Nguồn gốc
          </button>
          <button
            type="button"
            onClick={() => navigate('/dang-nhap')}
            className="font-body text-body-md text-on-surface-muted hover:text-primary transition-colors"
          >
            Cổng Quản trị
          </button>
        </div>
      </div>
    </footer>
  );
};

export const ToastBanner: React.FC = () => {
  const { toast } = useApp();
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-primary text-on-primary border border-on-primary/15 shadow-xl font-label text-label-lg font-medium whitespace-nowrap max-w-[92vw] truncate"
    >
      {toast}
    </div>
  );
};
