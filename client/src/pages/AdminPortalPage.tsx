import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { CreateArtisanAccount } from '../components/CreateArtisanAccount';
import { ApiError } from '../lib/api';
import { managementApi, uploadImages, type AdminStats, type AdminUser } from '../lib/managementApi';
import { publicApi, type CategoryDto } from '../lib/publicApi';
import type { NewsDetailDto } from '../lib/newsApi';
import type { QuoteSummary } from '../lib/quotesApi';

type Tab = 'overview' | 'users' | 'news' | 'categories' | 'quotes' | 'accounts';
const tabs: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' }, { id: 'users', label: 'Người dùng' },
  { id: 'news', label: 'Tin tức' }, { id: 'categories', label: 'Danh mục' },
  { id: 'quotes', label: 'Báo giá' }, { id: 'accounts', label: 'Cấp tài khoản' },
];
const emptyNews = { title: '', type: 'SU_KIEN', summary: '', content: '', status: 'DRAFT' };

export const AdminPortalPage: React.FC = () => {
  const { user, navigate } = useApp();
  const [tab, setTab] = useState<Tab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [news, setNews] = useState<NewsDetailDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [quotes, setQuotes] = useState<QuoteSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const [editingNews, setEditingNews] = useState<number | null>(null);
  const [newsForm, setNewsForm] = useState(emptyNews);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryUnit, setCategoryUnit] = useState('CHIEC');

  const load = useCallback(async () => {
    if (user?.role !== 'admin' || tab === 'accounts') return;
    setLoading(true); setError(null);
    try {
      if (tab === 'overview') setStats(await managementApi.adminStats());
      if (tab === 'users') setUsers(await managementApi.users());
      if (tab === 'news') setNews(await managementApi.adminNews());
      if (tab === 'categories') setCategories(await publicApi.categories());
      if (tab === 'quotes') setQuotes(await managementApi.adminQuotes());
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tải được dữ liệu quản trị.'); }
    finally { setLoading(false); }
  }, [user?.role, tab]);
  useEffect(() => { void load(); }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true); setError(null);
    try { await action(); await load(); }
    catch (cause) { setError(cause instanceof ApiError && cause.code === 'NEWS_NOT_DRAFT'
      ? 'Tin đã đăng, hãy chuyển sang ẩn thay vì xóa.'
      : cause instanceof Error ? cause.message : 'Không lưu được thay đổi.'); }
    finally { setBusy(false); }
  };

  const saveNews = async (event: React.FormEvent) => {
    event.preventDefault();
    await run(async () => {
      const coverImageId = coverFile ? (await uploadImages([coverFile]))[0].id : undefined;
      const input = { ...newsForm, ...(coverImageId ? { coverImageId } : {}) };
      if (editingNews) await managementApi.updateNews(editingNews, input);
      else await managementApi.createNews(input);
      setEditingNews(null); setNewsForm(emptyNews); setCoverFile(null);
    });
  };

  if (user?.role !== 'admin') return <main className="flex-1 p-8 text-center"><h1>Không có quyền truy cập</h1><button onClick={() => navigate('/dang-nhap')} className="text-primary underline">Đăng nhập Admin</button></main>;
  return <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-gutter-xl py-section grid gap-6">
    <h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary">Quản trị vCraft</h1>
    <nav className="flex flex-wrap gap-2" aria-label="Mục quản trị">{tabs.map((item) => <button key={item.id} type="button" onClick={() => { setTab(item.id); setTemporaryPassword(null); }}
      className={`rounded-full px-4 py-2 ${tab === item.id ? 'bg-primary text-on-primary' : 'bg-surface-elevated border border-soft-silk-sand text-primary'}`}>{item.label}</button>)}</nav>
    {error && <p role="alert" className="rounded-xl bg-status-rejected-bg p-3 text-status-rejected">{error} <button type="button" onClick={() => void load()} className="underline">Thử lại</button></p>}
    {loading && <p role="status">Đang tải dữ liệu...</p>}
    {tab === 'overview' && stats && <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Stat label="Xưởng" value={stats.workshops} /><Stat label="Sản phẩm" value={stats.products} />
      <Stat label="Tài khoản" value={Object.values(stats.usersByRole).reduce((a, b) => a + b, 0)} />
      <Stat label="Yêu cầu báo giá" value={Object.values(stats.quotesByStatus).reduce((a, b) => a + b, 0)} />
    </div>}
    {tab === 'users' && <div className="grid gap-3">{temporaryPassword && <p className="rounded-xl bg-status-approved-bg p-4 text-status-approved">Mật khẩu tạm (chỉ hiện một lần): <strong className="font-mono">{temporaryPassword}</strong></p>}
      {users.map((item) => <div key={item.id} className="rounded-2xl border border-soft-silk-sand bg-surface-elevated p-4 flex flex-wrap items-center justify-between gap-3"><div><strong>{item.fullName}</strong><p className="text-on-surface-muted">{item.email} · {item.role} · {item.status}</p></div><div className="flex gap-2">
        <button disabled={busy || item.email === user.email} onClick={() => void run(async () => { await managementApi.userStatus(item.id, item.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'); })} className="rounded-full border px-3 py-1 disabled:opacity-50">{item.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}</button>
        {item.role !== 'ADMIN' && <button disabled={busy} onClick={() => void run(async () => setTemporaryPassword((await managementApi.resetPassword(item.id)).temporaryPassword))} className="rounded-full border px-3 py-1 disabled:opacity-50">Cấp lại mật khẩu</button>}
      </div></div>)}{!loading && users.length === 0 && <p>Chưa có người dùng.</p>}</div>}
    {tab === 'news' && <div className="grid lg:grid-cols-2 gap-6"><form onSubmit={(event) => void saveNews(event)} className="rounded-2xl border border-soft-silk-sand bg-surface-elevated p-5 grid gap-3">
      <h2 className="font-headline text-headline-sm text-primary">{editingNews ? 'Sửa tin' : 'Soạn tin mới'}</h2>
      <label>Tiêu đề<input required minLength={2} maxLength={200} value={newsForm.title} onChange={(event) => setNewsForm({ ...newsForm, title: event.target.value })} className="block w-full border rounded-lg p-2" /></label>
      <label>Loại tin<select value={newsForm.type} onChange={(event) => setNewsForm({ ...newsForm, type: event.target.value })} className="block w-full border rounded-lg p-2"><option value="SU_KIEN">Sự kiện</option><option value="GIA_NGUYEN_LIEU">Giá nguyên liệu</option><option value="LICH_CAT_DIEN">Lịch cắt điện</option><option value="CHINH_SACH">Chính sách</option></select></label>
      <label>Tóm tắt<input maxLength={500} value={newsForm.summary} onChange={(event) => setNewsForm({ ...newsForm, summary: event.target.value })} className="block w-full border rounded-lg p-2" /></label>
      <label>Nội dung<textarea required rows={6} value={newsForm.content} onChange={(event) => setNewsForm({ ...newsForm, content: event.target.value })} className="block w-full border rounded-lg p-2" /></label>
      <label>Ảnh bìa<input type="file" accept="image/*" onChange={(event) => setCoverFile(event.target.files?.[0] || null)} className="block w-full" /></label>
      <button disabled={busy} className="rounded-full bg-accent px-5 py-2 text-on-accent disabled:opacity-50">Lưu tin</button>
    </form><div className="grid gap-3 content-start">{news.map((item) => <article key={item.id} className="rounded-2xl border border-soft-silk-sand bg-surface-elevated p-4 grid gap-2"><strong>{item.title}</strong><span className="text-on-surface-muted">{item.status}</span><div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => { setEditingNews(item.id); setNewsForm({ title: item.title, type: item.type, summary: item.summary || '', content: item.content, status: item.status }); }} className="underline">Sửa</button>
      <button type="button" disabled={busy} onClick={() => void run(() => managementApi.updateNews(item.id, { status: item.status === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED' }))} className="underline disabled:opacity-50">{item.status === 'PUBLISHED' ? 'Ẩn' : 'Đăng'}</button>
      {item.status === 'DRAFT' && <button type="button" disabled={busy} onClick={() => void run(() => managementApi.deleteNews(item.id))} className="underline text-status-rejected disabled:opacity-50">Xóa nháp</button>}
    </div></article>)}{!loading && news.length === 0 && <p>Chưa có tin.</p>}</div></div>}
    {tab === 'categories' && <div className="grid gap-3"><form onSubmit={(event) => { event.preventDefault(); void run(async () => { await managementApi.createCategory(categoryName, categoryUnit); setCategoryName(''); }); }} className="flex flex-wrap gap-2"><input required value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="Tên danh mục" className="border rounded-lg p-2" /><select value={categoryUnit} onChange={(event) => setCategoryUnit(event.target.value)} className="border rounded-lg p-2"><option value="CHIEC">Chiếc</option><option value="MET">Mét</option><option value="BO">Bộ</option></select><button disabled={busy} className="rounded-full bg-accent px-4 py-2 text-on-accent">Thêm</button></form>
      {categories.map((item) => <CategoryRow key={item.id} item={item} busy={busy} onSave={(name) => run(() => managementApi.updateCategory(item.id, name))} />)}</div>}
    {tab === 'quotes' && <div className="grid gap-3">{quotes.map((item) => <div key={item.code} className="rounded-2xl border border-soft-silk-sand bg-surface-elevated p-4"><strong>{item.title}</strong><p className="text-on-surface-muted">{item.code} · {item.status}</p></div>)}{!loading && quotes.length === 0 && <p>Chưa có báo giá.</p>}</div>}
    {tab === 'accounts' && <CreateArtisanAccount />}
  </main>;
};

function Stat({ label, value }: { label: string; value: number }) { return <div className="rounded-2xl border border-soft-silk-sand bg-surface-elevated p-5"><span className="text-on-surface-muted">{label}</span><strong className="block text-3xl text-primary">{value}</strong></div>; }
function CategoryRow({ item, busy, onSave }: { item: CategoryDto; busy: boolean; onSave: (name: string) => Promise<void> }) {
  const [name, setName] = useState(item.name);
  return <form onSubmit={(event) => { event.preventDefault(); void onSave(name); }} className="flex flex-wrap items-center gap-3 rounded-xl border border-soft-silk-sand p-3"><input value={name} onChange={(event) => setName(event.target.value)} className="flex-1 border rounded-lg p-2" /><span className="text-on-surface-muted">{item.defaultUnit}</span><button disabled={busy || name.trim() === item.name} className="rounded-full border px-4 py-2 disabled:opacity-50">Lưu</button></form>;
}
