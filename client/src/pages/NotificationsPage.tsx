import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ApiError } from '../lib/api';
import { notificationsApi, type ServerNotification } from '../lib/notificationsApi';

export const NotificationsPage: React.FC = () => {
  const { user, notifications, markAllNotificationsRead, refreshUnreadCount, navigate } = useApp();
  const [items, setItems] = useState<ServerNotification[]>([]);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unreadOnly, setUnreadOnly] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void notificationsApi.list().then((result) => { if (active) { setItems(result); setDemo(false); } }).catch((cause) => {
      if (!active) return;
      if (cause instanceof ApiError && cause.status === 404) setDemo(true);
      else setError(cause instanceof Error ? cause.message : 'Không tải được thông báo.');
    });
    return () => { active = false; };
  }, [user?.email]);

  const markAll = async () => {
    if (demo) { markAllNotificationsRead(); return; }
    try {
      await notificationsApi.markAllRead();
      setItems((old) => old.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
      await refreshUnreadCount();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không đánh dấu được thông báo.'); }
  };

  const open = async (item: ServerNotification) => {
    try {
      if (!item.readAt) {
        await notificationsApi.markRead(item.id);
        setItems((old) => old.map((current) => current.id === item.id ? { ...current, readAt: new Date().toISOString() } : current));
        await refreshUnreadCount();
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không cập nhật được thông báo.'); }
    const quoteCode = item.link?.match(/^\/bao-gia\/([^/?#]+)/)?.[1];
    if (quoteCode) navigate({ path: '/buyer/bao-gia/chi-tiet', quoteCode: decodeURIComponent(quoteCode) });
  };

  if (!user) return <main className="flex-1 p-8 text-center"><button type="button" onClick={() => navigate('/dang-nhap')} className="text-on-accent-container underline">Đăng nhập để xem thông báo</button></main>;
  const visibleItems = demo
    ? notifications.filter((item) => !unreadOnly || !item.read).map((item) => ({ id: item.id, title: item.title, detail: item.message, date: item.time, read: item.read, link: null as string | null }))
    : items.filter((item) => !unreadOnly || !item.readAt).map((item) => ({ id: item.id, title: item.title, detail: item.type.replaceAll('_', ' '), date: new Date(item.createdAt).toLocaleString('vi-VN'), read: !!item.readAt, link: item.link }));
  const hasUnread = visibleItems.some((item) => !item.read);

  return <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-gutter-xl py-section flex flex-col gap-gutter-lg">
    <div className="flex flex-wrap justify-between items-end gap-4"><div><span className="font-label text-on-accent-container">Hộp thư vCraft</span><h1 className="font-display text-headline-lg font-semibold text-primary">Thông báo</h1></div>{hasUnread && <button type="button" onClick={() => void markAll()} className="inline-flex items-center gap-2 rounded-full bg-surface-elevated border border-soft-silk-sand px-4 py-2 text-primary"><CheckCheck className="w-4 h-4" />Đánh dấu đã đọc</button>}</div>
    <label className="self-start flex items-center gap-2 font-label text-on-surface-muted"><input type="checkbox" checked={unreadOnly} onChange={(event) => setUnreadOnly(event.target.checked)} />Chỉ xem chưa đọc</label>
    {demo && <p className="rounded-xl bg-champagne-cream p-3 text-on-surface-muted">Đang xem thông báo mẫu; API thông báo chưa có trên máy chủ hiện tại.</p>}
    {error && <p role="alert" className="rounded-xl bg-status-rejected-bg p-3 text-status-rejected">{error}</p>}
    <div className="grid gap-3">{visibleItems.length ? visibleItems.map((item) => <button type="button" key={item.id} onClick={() => { if (!demo) { const original = items.find((current) => current.id === item.id); if (original) void open(original); } }} className={`w-full rounded-2xl border p-gutter-lg flex items-start gap-4 text-left ${item.read ? 'bg-surface-elevated border-soft-silk-sand' : 'bg-champagne-cream border-accent/40'}`}><span className="w-10 h-10 rounded-full bg-surface-elevated flex items-center justify-center text-primary shrink-0"><Bell className="w-4 h-4" /></span><span className="flex-1 min-w-0"><strong className="font-headline text-title-md text-primary">{item.title}</strong><span className="block font-body text-body-md text-on-surface-muted mt-1">{item.detail}</span><span className="block font-label text-label-md text-on-surface-muted mt-2">{item.date}</span></span></button>) : <p className="text-center text-on-surface-muted p-8">Không có thông báo.</p>}</div>
  </main>;
};
