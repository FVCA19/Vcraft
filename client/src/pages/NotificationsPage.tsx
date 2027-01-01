import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { notificationsApi, type ServerNotification } from '../lib/notificationsApi';

export const NotificationsPage: React.FC = () => {
  const { user, refreshUnreadCount, navigate } = useApp();
  const [items, setItems] = useState<ServerNotification[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try { setItems(await notificationsApi.list()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tải được thông báo.'); }
    finally { setLoading(false); }
  }, [user?.email]);

  useEffect(() => { void load(); }, [load]);

  const markAll = async () => {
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
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không cập nhật được thông báo.'); return; }
    const quoteCode = item.link?.match(/^\/bao-gia\/([^/?#]+)/)?.[1];
    if (quoteCode) navigate({ path: '/buyer/bao-gia/chi-tiet', quoteCode: decodeURIComponent(quoteCode) });
  };

  if (!user) return <main className="flex-1 p-8 text-center"><button type="button" onClick={() => navigate('/dang-nhap')} className="text-on-accent-container underline">Đăng nhập để xem thông báo</button></main>;
  const visible = items.filter((item) => !unreadOnly || !item.readAt);
  return <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-gutter-xl py-section flex flex-col gap-gutter-lg">
    <div className="flex flex-wrap justify-between items-end gap-4"><h1 className="font-display text-headline-lg font-semibold text-primary">Thông báo</h1>
      {items.some((item) => !item.readAt) && <button type="button" onClick={() => void markAll()} className="inline-flex items-center gap-2 rounded-full border border-soft-silk-sand px-4 py-2 text-primary"><CheckCheck className="w-4 h-4" />Đánh dấu đã đọc</button>}</div>
    <label className="self-start flex items-center gap-2 text-on-surface-muted"><input type="checkbox" checked={unreadOnly} onChange={(event) => setUnreadOnly(event.target.checked)} />Chỉ xem chưa đọc</label>
    {error && <p role="alert" className="rounded-xl bg-status-rejected-bg p-3 text-status-rejected">{error} <button type="button" onClick={() => void load()} className="underline">Thử lại</button></p>}
    {loading ? <p role="status">Đang tải thông báo...</p> : <div className="grid gap-3">{visible.length ? visible.map((item) => <button type="button" key={item.id} onClick={() => void open(item)} className={`w-full rounded-2xl border p-gutter-lg flex items-start gap-4 text-left ${item.readAt ? 'bg-surface-elevated border-soft-silk-sand' : 'bg-champagne-cream border-accent/40'}`}><Bell className="w-5 h-5 text-primary shrink-0" /><span className="flex-1 min-w-0"><strong className="block text-primary">{item.title}</strong><span className="block text-on-surface-muted">{item.type.replaceAll('_', ' ')}</span><span className="block text-body-md text-on-surface-muted">{new Date(item.createdAt).toLocaleString('vi-VN')}</span></span></button>) : <p className="p-8 text-center text-on-surface-muted">Không có thông báo.</p>}</div>}
  </main>;
};
