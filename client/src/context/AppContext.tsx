import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { authApi, type ApiUser } from '../lib/api';
import { notificationsApi } from '../lib/notificationsApi';
import { newsApi } from '../lib/newsApi';
import { publicApi } from '../lib/publicApi';
import type {
  AppNotification,
  AuthUser,
  NewsArticle,
  Product,
  ProductionBatch,
  RfqRequest,
  RoutePath,
  RouteState,
  UserRole,
  VisitBooking,
  Workshop,
} from '../types';
import {
  INITIAL_NOTIFICATIONS,
  INITIAL_RFQS,
} from '../data/mockData';

const STORAGE_KEYS = {
  user: 'vcraft_auth_user',
  rfqs: 'vcraft_rfqs',
  visits: 'vcraft_visits',
  workshops: 'vcraft_workshops',
  products: 'vcraft_products',
  batches: 'vcraft_batches',
  news: 'vcraft_news',
  notifications: 'vcraft_notifications',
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
    : matched?.path ?? (validPaths.includes(pathPart as RoutePath) ? (pathPart as RoutePath) : '/');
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
  rfqs: RfqRequest[];
  visits: VisitBooking[];
  notifications: AppNotification[];
  unreadCount: number;
  refreshUnreadCount: () => Promise<void>;
  addRfq: (payload: Omit<RfqRequest, 'id' | 'createdAt' | 'status'>) => RfqRequest;
  replyRfq: (id: string, quotedPrice: string, artisanReply: string) => void;
  acceptRfq: (id: string) => void;
  addVisitBooking: (payload: Omit<VisitBooking, 'id' | 'createdAt'>) => VisitBooking;
  addProduct: (product: Omit<Product, 'id'>) => Product;
  addBatch: (batch: ProductionBatch) => void;
  toggleWorkshopVerification: (workshopId: string) => void;
  verifyCertificate: (workshopId: string, certId: string) => void;
  addNewsArticle: (article: Omit<NewsArticle, 'id'>) => void;
  toggleNewsPublish: (newsId: string) => void;
  markAllNotificationsRead: () => void;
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
  const [rfqs, setRfqs] = useState<RfqRequest[]>(() =>
    readJson<RfqRequest[]>(STORAGE_KEYS.rfqs, INITIAL_RFQS)
  );
  const [visits, setVisits] = useState<VisitBooking[]>(() =>
    readJson<VisitBooking[]>(STORAGE_KEYS.visits, [])
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    readJson<AppNotification[]>(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );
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
      } catch { /* API thông báo chưa có: giữ dữ liệu mẫu cho bản xem trước. */ }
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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.rfqs, JSON.stringify(rfqs));
    } catch {}
  }, [rfqs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.visits, JSON.stringify(visits));
    } catch {}
  }, [visits]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications));
    } catch {}
  }, [notifications]);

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
      workshopId: profile.workshop?.slug, mustChangePassword: profile.mustChangePassword });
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

  const pushNotification = useCallback((notif: Omit<AppNotification, 'id' | 'time' | 'read'>) => {
    setNotifications((prev) => [
      {
        ...notif,
        id: `notif-${Date.now()}`,
        time: 'Vừa xong',
        read: false,
      },
      ...prev,
    ]);
  }, []);

  const addRfq = useCallback(
    (payload: Omit<RfqRequest, 'id' | 'createdAt' | 'status'>) => {
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, '0');
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const created: RfqRequest = {
        ...payload,
        id: `RFQ-2026-${Math.floor(200 + Math.random() * 799)}`,
        createdAt: `${dd}/${mm}/${now.getFullYear()}`,
        status: 'pending',
      };
      setRfqs((prev) => [created, ...prev]);
      pushNotification({
        title: `Đã gửi yêu cầu báo giá ${created.id}`,
        message: `${created.productName} (${created.quantity}) tới ${created.workshopName}.`,
        type: 'rfq',
        roleTarget: 'all',
      });
      return created;
    },
    [pushNotification]
  );

  const replyRfq = useCallback(
    (id: string, quotedPrice: string, artisanReply: string) => {
      setRfqs((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'quoted', quotedPrice, artisanReply } : r))
      );
      pushNotification({
        title: `Xưởng đã phản hồi báo giá ${id}`,
        message: `Giá chào: ${quotedPrice}.`,
        type: 'rfq',
        roleTarget: 'buyer',
      });
      showToast('Đã gửi báo giá phản hồi cho đối tác mua sỉ.');
    },
    [pushNotification, showToast]
  );

  const acceptRfq = useCallback(
    (id: string) => {
      setRfqs((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'accepted' } : r)));
      showToast(`Đã xác nhận đặt hàng cho yêu cầu ${id}.`);
    },
    [showToast]
  );

  const addVisitBooking = useCallback(
    (payload: Omit<VisitBooking, 'id' | 'createdAt'>) => {
      const booking: VisitBooking = {
        ...payload,
        id: `VISIT-${Date.now()}`,
        createdAt: new Date().toLocaleDateString('vi-VN'),
      };
      setVisits((prev) => [booking, ...prev]);
      pushNotification({
        title: 'Đặt lịch thăm xưởng thành công',
        message: `${payload.workshopName} vào ngày ${payload.date} (${payload.guests} khách).`,
        type: 'event',
        roleTarget: 'all',
      });
      return booking;
    },
    [pushNotification]
  );

  const addProduct = useCallback(
    (product: Omit<Product, 'id'>) => {
      const id = `sp-${Date.now()}`;
      const next: Product = { ...product, id };
      setProducts((prev) => [next, ...prev]);
      showToast(`Đã thêm sản phẩm "${product.name}" lên danh mục.`);
      return next;
    },
    [showToast]
  );

  const addBatch = useCallback(
    (batch: ProductionBatch) => {
      setBatches((prev) => [batch, ...prev]);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === batch.productId && !p.batchCodes.includes(batch.code)
            ? { ...p, batchCodes: [batch.code, ...p.batchCodes] }
            : p
        )
      );
      showToast(`Đã phát hành mã truy xuất ${batch.code}.`);
    },
    [showToast]
  );

  const toggleWorkshopVerification = useCallback(
    (workshopId: string) => {
      setWorkshops((prev) =>
        prev.map((w) => (w.id === workshopId ? { ...w, verified: !w.verified } : w))
      );
      showToast('Đã cập nhật trạng thái xác thực hộ xưởng.');
    },
    [showToast]
  );

  const verifyCertificate = useCallback(
    (workshopId: string, certId: string) => {
      setWorkshops((prev) =>
        prev.map((w) =>
          w.id === workshopId
            ? {
                ...w,
                certificates: w.certificates.map((c) =>
                  c.id === certId ? { ...c, status: 'verified' } : c
                ),
              }
            : w
        )
      );
      showToast('Đã phê duyệt chứng nhận chất lượng.');
    },
    [showToast]
  );

  const addNewsArticle = useCallback(
    (article: Omit<NewsArticle, 'id'>) => {
      setNews((prev) => [{ ...article, id: `news-${Date.now()}` }, ...prev]);
      showToast('Đã xuất bản bài viết mới lên mục Tin tức.');
    },
    [showToast]
  );

  const toggleNewsPublish = useCallback(
    (newsId: string) => {
      setNews((prev) =>
        prev.map((n) => (n.id === newsId ? { ...n, published: !n.published } : n))
      );
      showToast('Đã cập nhật trạng thái hiển thị bài viết.');
    },
    [showToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const unreadCount = remoteUnreadCount ?? notifications.filter((n) => !n.read).length;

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
        rfqs,
        visits,
        notifications,
        unreadCount,
        refreshUnreadCount,
        addRfq,
        replyRfq,
        acceptRfq,
        addVisitBooking,
        addProduct,
        addBatch,
        toggleWorkshopVerification,
        verifyCertificate,
        addNewsArticle,
        toggleNewsPublish,
        markAllNotificationsRead,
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
