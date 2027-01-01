import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { authApi, type ApiUser } from '../lib/api';
import { notificationsApi } from '../lib/notificationsApi';
import { newsApi } from '../lib/newsApi';
import { publicApi } from '../lib/publicApi';
import type {
  AuthUser,
  NewsArticle,
  Product,
  ProductionBatch,
  RoutePath,
  RouteState,
  UserRole,
  Workshop,
} from '../types';

const STORAGE_KEYS = {
  user: 'vcraft_auth_user',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function parseLocationToRoute(pathPart: string, search: string): RouteState {
  const params = new URLSearchParams(search);
  const validPaths: RoutePath[] = [
    '/',
    '/san-pham',
    '/san-pham/chi-tiet',
    '/xuong-lua',
    '/ban-do',
    '/tin-tuc',
    '/tin-tuc/chi-tiet',
    '/dang-ky',
    '/dang-nhap',
    '/doi-mat-khau',
    '/ho-so',
    '/khong-tim-thay',
    '/truy-xuat',
    '/buyer/bao-gia',
    '/buyer/bao-gia/chi-tiet',
    '/artisan',
    '/admin',
    '/thong-bao',
  ];
  const oldLoginPaths = ['/chon-vai-tro', '/dang-nhap/buyer', '/dang-nhap/artisan', '/dang-nhap/admin'];
  const dynamic = [
    { pattern: /^\/san-pham\/([^/]+)$/, path: '/san-pham/chi-tiet', key: 'productId' },
    { pattern: /^\/xuong\/([^/]+)$/, path: '/xuong-lua', key: 'workshopId' },
    { pattern: /^\/lo\/([^/]+)$/, path: '/truy-xuat', key: 'batchCode' },
    { pattern: /^\/bao-gia\/([^/]+)$/, path: '/buyer/bao-gia/chi-tiet', key: 'quoteCode' },
    { pattern: /^\/tin-tuc\/([^/]+)$/, path: '/tin-tuc/chi-tiet', key: 'newsId' },
  ] as const;
  const matched = dynamic.find(({ pattern }) => pattern.test(pathPart));
  const path = oldLoginPaths.includes(pathPart) ? '/dang-nhap'
    : matched?.path ?? (validPaths.includes(pathPart as RoutePath) ? (pathPart as RoutePath) : '/khong-tim-thay');
  return {
    path,
    productId: matched?.key === 'productId' ? decodeURIComponent(pathPart.split('/')[2]) : params.get('product') || undefined,
    workshopId: matched?.key === 'workshopId' ? decodeURIComponent(pathPart.split('/')[2]) : params.get('workshop') || undefined,
    batchCode: matched?.key === 'batchCode' ? decodeURIComponent(pathPart.split('/')[2]) : params.get('batch') || undefined,
    newsId: matched?.key === 'newsId' ? decodeURIComponent(pathPart.split('/')[2]) : params.get('article') || undefined,
    quoteCode: matched?.key === 'quoteCode' ? decodeURIComponent(pathPart.split('/')[2]) : params.get('quote') || undefined,
  };
}

function routeToUrl(route: RouteState): string {
  if (route.path === '/san-pham/chi-tiet' && route.productId) return `/san-pham/${encodeURIComponent(route.productId)}`;
  if (route.path === '/xuong-lua' && route.workshopId) return `/xuong/${encodeURIComponent(route.workshopId)}`;
  if (route.path === '/truy-xuat' && route.batchCode) return `/lo/${encodeURIComponent(route.batchCode)}`;
  if (route.path === '/buyer/bao-gia/chi-tiet' && route.quoteCode) return `/bao-gia/${encodeURIComponent(route.quoteCode)}`;
  if (route.path === '/tin-tuc/chi-tiet' && route.newsId) return `/tin-tuc/${encodeURIComponent(route.newsId)}`;
  const params = new URLSearchParams();
  if (route.productId) params.set('product', route.productId);
  if (route.workshopId) params.set('workshop', route.workshopId);
  if (route.batchCode) params.set('batch', route.batchCode);
  if (route.newsId) params.set('article', route.newsId);
  if (route.quoteCode) params.set('quote', route.quoteCode);
  const qs = params.toString();
  return `${route.path}${qs ? `?${qs}` : ''}`;
}

interface AppContextValue {
  route: RouteState;
  navigate: (next: RouteState | RoutePath) => void;
  user: AuthUser | null;
  setAuthenticatedUser: (profile: ApiUser) => void;
  logout: () => Promise<void>;
  workshops: Workshop[];
  products: Product[];
  batches: ProductionBatch[];
  publicLoading: boolean;
  publicError: string | null;
  news: NewsArticle[];
  unreadCount: number;
  refreshUnreadCount: () => Promise<void>;
  toast: string | null;
  showToast: (message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const routerNavigate = useNavigate();
  const route = parseLocationToRoute(location.pathname, location.search);
  const [user, setUser] = useState<AuthUser | null>(() => readJson<AuthUser | null>(STORAGE_KEYS.user, null));
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [batches, setBatches] = useState<ProductionBatch[]>([]);
  const [publicLoading, setPublicLoading] = useState(true);
  const [publicError, setPublicError] = useState<string | null>(null);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [remoteUnreadCount, setRemoteUnreadCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([publicApi.workshops(), publicApi.products()]).then(([nextWorkshops, nextProducts]) => {
      if (active) { setWorkshops(nextWorkshops); setProducts(nextProducts); setPublicError(null); }
    }).catch((cause: unknown) => {
      if (active) setPublicError(cause instanceof Error ? cause.message : 'Không tải được dữ liệu công khai.');
    }).finally(() => { if (active) setPublicLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    newsApi.list().then((rows) => {
      if (active) setNews(rows.map((item) => ({
        id: item.slug, category: item.type === 'SU_KIEN' ? 'festival' : 'exhibition',
        categoryLabel: item.type === 'SU_KIEN' ? 'Sự kiện' : 'Thông tin làng nghề',
        badgeVariant: item.isPinned ? 'accent' : 'primary', date: item.publishedAt ? new Date(item.publishedAt).toLocaleDateString('vi-VN') : '',
        title: item.title, excerpt: item.summary || '', location: 'Vạn Phúc, Hà Đông', content: [],
        image: item.coverUrl || '', fallbackImage: '', featured: item.isPinned, published: true,
      })));
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (route.productId) void publicApi.product(route.productId).then((item) => {
      if (active) setProducts((prev) => [item, ...prev.filter((other) => other.id !== item.id)]);
    }).catch(() => {});
    if (route.workshopId) void publicApi.workshop(route.workshopId).then((item) => {
      if (active) setWorkshops((prev) => [item, ...prev.filter((other) => other.id !== item.id)]);
    }).catch(() => {});
    if (route.batchCode) void publicApi.batch(route.batchCode).then((item) => {
      if (active) setBatches((prev) => [item, ...prev.filter((other) => other.code !== item.code)]);
    }).catch(() => {});
    return () => { active = false; };
  }, [route.productId, route.workshopId, route.batchCode]);

  const refreshUnreadCount = useCallback(async () => {
    const result = await notificationsApi.unreadCount();
    setRemoteUnreadCount(result.count);
  }, []);

  useEffect(() => {
    if (!user) { setRemoteUnreadCount(null); return; }
    let active = true;
    const poll = async () => {
      try {
        const result = await notificationsApi.unreadCount();
        if (active) setRemoteUnreadCount(result.count);
      } catch { if (active) setRemoteUnreadCount(0); }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 30_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [user?.email]);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    const onLoginRequired = () => routerNavigate('/dang-nhap');
    const onPasswordChangeRequired = () => routerNavigate('/doi-mat-khau');
    window.addEventListener('vcraft:unauthorized', onUnauthorized);
    window.addEventListener('vcraft:login-required', onLoginRequired);
    window.addEventListener('vcraft:password-change-required', onPasswordChangeRequired);
    return () => {
      window.removeEventListener('vcraft:unauthorized', onUnauthorized);
      window.removeEventListener('vcraft:login-required', onLoginRequired);
      window.removeEventListener('vcraft:password-change-required', onPasswordChangeRequired);
    };
  }, [routerNavigate]);

  useEffect(() => {
    if (!user) return;
    void authApi.me().then((profile) => {
      setAuthenticatedUser(profile);
      if (profile.mustChangePassword) routerNavigate('/doi-mat-khau', { replace: true });
    }).catch(() => setUser(null));
  // Validate a stored session once when the app starts.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      if (user) localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
      else localStorage.removeItem(STORAGE_KEYS.user);
    } catch {}
  }, [user]);

  const navigate = useCallback((next: RouteState | RoutePath) => {
    const target: RouteState = typeof next === 'string' ? { path: next } : next;
    routerNavigate(routeToUrl(target));
    window.scrollTo({ top: 0 });
  }, [routerNavigate]);

  const setAuthenticatedUser = useCallback((profile: ApiUser) => {
    const role = profile.role.toLowerCase() as UserRole;
    const name = profile.fullName.trim();
    const parts = name.split(/\s+/);
    const initials = parts.slice(-2).map((part) => part[0]).join('').toUpperCase();
    setUser({ role, name, email: profile.email, initials,
      label: role === 'buyer' ? 'Đơn sỉ' : role === 'artisan' ? 'Nghệ nhân' : 'Quản trị',
      workshopId: profile.workshop?.slug, mustChangePassword: profile.mustChangePassword, avatarUrl: profile.avatarUrl });
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
      setUser(null);
      showToast('Đã đăng xuất khỏi tài khoản vCraft.');
      navigate(['/buyer/bao-gia', '/buyer/bao-gia/chi-tiet', '/artisan', '/admin', '/thong-bao'].includes(route.path) ? '/dang-nhap' : '/');
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : 'Không thể đăng xuất.');
    }
  }, [navigate, route.path, showToast]);

  const unreadCount = remoteUnreadCount ?? 0;

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        user,
        setAuthenticatedUser,
        logout,
        workshops,
        products,
        batches,
        publicLoading,
        publicError,
        news,
        unreadCount,
        refreshUnreadCount,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
