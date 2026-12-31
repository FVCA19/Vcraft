import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { WorkshopCard } from '../components/WorkshopCard';
import { publicApi, type CategoryDto } from '../lib/publicApi';
import type { Workshop } from '../types';

function initialFilters() {
  const params = new URLSearchParams(window.location.search);
  return { q: params.get('q') || '', category: params.get('category') || '', open: params.get('openForVisit') === 'true' };
}

export const WorkshopDirectoryPage: React.FC = () => {
  const { navigate } = useApp();
  const [initial] = useState(initialFilters);
  const [q, setQ] = useState(initial.q);
  const [category, setCategory] = useState(initial.category);
  const [open, setOpen] = useState(initial.open);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    publicApi.categories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category) params.set('category', category);
    if (open) params.set('openForVisit', 'true');
    window.history.replaceState(null, '', `/xuong-lua${params.size ? `?${params}` : ''}`);
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      publicApi.workshops({ q: q.trim(), category, openForVisit: open }).then((rows) => {
        if (active) setWorkshops(rows);
      }).catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Không tải được danh sách xưởng.');
      }).finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [q, category, open]);

  return <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-gutter-xl py-section grid gap-gutter-xl">
    <header className="grid gap-3">
      <h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary">Danh sách xưởng lụa</h1>
      <p className="font-body text-on-surface-muted">Khám phá các xưởng tại làng lụa Vạn Phúc.</p>
    </header>
    <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
      <label className="relative flex-1 max-w-md">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-muted" aria-hidden="true" />
        <span className="sr-only">Tìm xưởng</span>
        <input type="search" value={q} onChange={(event) => setQ(event.target.value)} placeholder="Tìm tên, địa chỉ xưởng"
          className="w-full pl-11 pr-4 py-2.5 rounded-full border border-soft-silk-sand bg-surface-elevated" />
      </label>
      <label className="sr-only" htmlFor="workshop-category">Danh mục</label>
      <select id="workshop-category" value={category} onChange={(event) => setCategory(event.target.value)}
        className="px-4 py-2.5 rounded-full border border-soft-silk-sand bg-surface-elevated text-primary">
        <option value="">Tất cả danh mục</option>
        {categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
      </select>
      <label className="flex items-center gap-2 text-primary font-label">
        <input type="checkbox" checked={open} onChange={(event) => setOpen(event.target.checked)} />
        Nhận khách tham quan
      </label>
      <button type="button" onClick={() => navigate('/ban-do')} className="px-5 py-2.5 rounded-full bg-accent text-on-accent">Xem bản đồ</button>
    </div>
    {error && <p role="alert" className="text-status-rejected">{error}</p>}
    {loading ? <p role="status" className="text-on-surface-muted">Đang tải danh sách xưởng...</p>
      : !error && workshops.length === 0 ? <p className="rounded-2xl bg-surface-elevated p-8 text-on-surface-muted">Không có xưởng phù hợp.</p>
      : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
        {workshops.map((workshop) => <WorkshopCard key={workshop.id} workshop={workshop}
          onOpen={() => navigate({ path: '/xuong-lua', workshopId: workshop.id })} />)}
      </div>}
  </main>;
};
