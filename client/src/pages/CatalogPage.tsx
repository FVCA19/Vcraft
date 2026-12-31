import React, { useEffect, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ProductCard } from '../components/ProductCard';
import { publicApi, type CategoryDto, type FacetsDto } from '../lib/publicApi';
import type { Product } from '../types';

const PRICE_OPTIONS = [
  { value: 'under-450', label: 'Dưới 450.000 ₫' },
  { value: '450-800', label: '450.000 – 800.000 ₫' },
  { value: 'over-800', label: 'Trên 800.000 ₫' },
];

type SortBy = 'newest' | 'price-asc' | 'price-desc';

function readCatalogFilters() {
  const params = new URLSearchParams(window.location.search);
  const sort = params.get('sort');
  const page = Number(params.get('page'));
  return {
    search: params.get('q') || '',
    sortBy: (sort === 'price-asc' || sort === 'price-desc' ? sort : 'newest') as SortBy,
    categories: params.getAll('category'),
    workshops: params.getAll('workshop'),
    prices: params.getAll('price').filter((value) => PRICE_OPTIONS.some((option) => option.value === value)),
    color: params.get('color') || '',
    material: params.get('material') || '',
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

export const CatalogPage: React.FC = () => {
  const { navigate, workshops } = useApp();
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [facets, setFacets] = useState<FacetsDto | null>(null);
  const [color, setColor] = useState(() => readCatalogFilters().color);
  const [material, setMaterial] = useState(() => readCatalogFilters().material);
  const [items, setItems] = useState<Product[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    publicApi.categories().then((rows) => { if (active) setCategories(rows); }).catch(() => {});
    publicApi.facets().then((result) => { if (active) setFacets(result); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const [initialFilters] = useState(readCatalogFilters);
  const [search, setSearch] = useState(initialFilters.search);
  const [sortBy, setSortBy] = useState<SortBy>(initialFilters.sortBy);
  const [draftCategories, setDraftCategories] = useState<string[]>(initialFilters.categories);
  const [draftWorkshops, setDraftWorkshops] = useState<string[]>(initialFilters.workshops);
  const [draftPrices, setDraftPrices] = useState<string[]>(initialFilters.prices);
  const [appliedCategories, setAppliedCategories] = useState<string[]>(initialFilters.categories);
  const [appliedWorkshops, setAppliedWorkshops] = useState<string[]>(initialFilters.workshops);
  const [appliedPrices, setAppliedPrices] = useState<string[]>(initialFilters.prices);
  const [page, setPage] = useState(initialFilters.page);

  const requestFilters = {
    q: search.trim(), category: appliedCategories[0], workshop: appliedWorkshops[0], color, material,
    sort: sortBy === 'price-asc' ? 'price_asc' : sortBy === 'price-desc' ? 'price_desc' : 'newest',
    minPrice: appliedPrices[0] === '450-800' ? 450000 : appliedPrices[0] === 'over-800' ? 800001 : undefined,
    maxPrice: appliedPrices[0] === 'under-450' ? 449999 : appliedPrices[0] === '450-800' ? 800000 : undefined,
  };
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const results = await Promise.all(Array.from({ length: page }, (_, index) => publicApi.productPage(index + 1, requestFilters)));
        if (active) {
          setItems(results.flatMap((result) => result.items));
          setHasMore(results.at(-1)?.hasMore || false);
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Không tải được sản phẩm.');
      } finally { if (active) setLoading(false); }
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [search, sortBy, appliedCategories, appliedWorkshops, appliedPrices, color, material]);

  const loadMore = async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    setError(null);
    try {
      const result = await publicApi.productPage(page + 1, requestFilters);
      setItems((previous) => [...previous, ...result.items]);
      setHasMore(result.hasMore);
      setPage(page + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không tải thêm được sản phẩm.');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    if (sortBy !== 'newest') params.set('sort', sortBy);
    appliedCategories.forEach((value) => params.append('category', value));
    appliedWorkshops.forEach((value) => params.append('workshop', value));
    appliedPrices.forEach((value) => params.append('price', value));
    if (color) params.set('color', color);
    if (material) params.set('material', material);
    if (page > 1) params.set('page', String(page));
    const url = `/san-pham${params.size ? `?${params}` : ''}`;
    if (window.location.pathname + window.location.search !== url) window.history.replaceState(null, '', url);
  }, [search, sortBy, appliedCategories, appliedWorkshops, appliedPrices, page, color, material]);

  const toggleItem = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? [] : [value]);
  };

  const applyFilters = () => {
    setAppliedCategories(draftCategories);
    setAppliedWorkshops(draftWorkshops);
    setAppliedPrices(draftPrices);
    setPage(1);
  };

  const clearFilters = () => {
    setDraftCategories([]);
    setDraftWorkshops([]);
    setDraftPrices([]);
    setAppliedCategories([]);
    setAppliedWorkshops([]);
    setAppliedPrices([]);
    setSearch('');
    setSortBy('newest');
    setColor('');
    setMaterial('');
    setPage(1);
  };


  return (
    <div className="flex-1">
      {/* Champagne Header Banner */}
      <section className="relative w-full bg-champagne-cream overflow-hidden border-b border-soft-silk-sand">
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M0,140 C340,60 680,210 1040,120 C1240,70 1360,110 1440,85 L1440,220 L0,220 Z"
            fill="var(--color-raw-silk-ivory)"
            opacity="0.55"
          />
          <path
            d="M0,175 C420,105 860,215 1440,145 L1440,220 L0,220 Z"
            fill="var(--color-raw-silk-ivory)"
            opacity="0.9"
          />
          <path
            d="M880,0 C1020,75 1180,35 1440,95 L1440,0 Z"
            fill="var(--color-soft-silk-sand)"
            opacity="0.55"
          />
        </svg>

        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-gutter-xl py-12 flex flex-col gap-gutter-lg">
          <nav aria-label="Breadcrumb" className="font-label text-label-md font-medium text-on-surface-muted flex items-center gap-2">
            <button type="button" onClick={() => navigate('/')} className="hover:text-primary transition-colors">
              Trang chủ
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-primary">Sản phẩm lụa</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg">
            <div>
              <h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary text-balance">
                Danh mục Sản phẩm Lụa Vạn Phúc
              </h1>
              <p className="font-body text-body-md text-on-surface-muted mt-1 max-w-prose">
                Khám phá lụa tơ tằm 100% dệt thủ công, khăn choàng, áo dài và các dòng vải sỉ B2B trực tiếp từ nghệ nhân Vạn Phúc.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-on-surface-muted absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Tìm tên sản phẩm, xưởng..."
                  className="pl-11 pr-5 py-2.5 w-full sm:w-72 rounded-full border border-soft-silk-sand bg-surface-elevated font-body text-body-md text-on-surface shadow-[0_6px_20px_-8px_var(--color-shadow-sand-12)] focus:border-primary"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value as SortBy); setPage(1); }}
                aria-label="Sắp xếp sản phẩm"
                className="pl-4 pr-9 py-2.5 rounded-full border border-soft-silk-sand bg-surface-elevated font-label text-label-lg font-medium text-primary shadow-[0_6px_20px_-8px_var(--color-shadow-sand-12)] focus:border-primary"
              >
                <option value="newest">Mới nhất</option>
                <option value="price-asc">Giá tăng dần</option>
                <option value="price-desc">Giá giảm dần</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-gutter-xl py-section flex flex-col lg:flex-row items-start gap-gutter-xl">
        {/* Left Filter Card */}
        <aside className="w-full lg:w-[280px] shrink-0 bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)] flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between pb-3 border-b border-soft-silk-sand">
            <h2 className="font-headline text-headline-sm font-semibold text-primary">Bộ lọc Sản phẩm</h2>
            <SlidersHorizontal className="w-4 h-4 text-on-surface-muted" aria-hidden="true" />
          </div>

          <div className="flex flex-col gap-2.5">
            <h3 className="font-label text-label-lg font-medium text-primary">Phân loại lụa</h3>
            {categories.map((opt) => (
              <label key={opt.slug} className="flex items-center gap-2.5 cursor-pointer font-body text-body-md text-on-surface">
                <input
                  type="checkbox"
                  checked={draftCategories.includes(opt.slug)}
                  onChange={() => toggleItem(draftCategories, opt.slug, setDraftCategories)}
                  className="w-4 h-4 rounded-sm border-soft-silk-sand accent-primary"
                />
                <span>{opt.name}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 pt-3 border-t border-soft-silk-sand">
            <label className="font-label text-label-lg font-medium text-primary">Màu sắc
              <select value={color} onChange={(event) => { setColor(event.target.value); setPage(1); }} className="block w-full mt-2 p-2 rounded-lg border border-soft-silk-sand">
                <option value="">Tất cả màu</option>
                {facets?.colors.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="font-label text-label-lg font-medium text-primary">Chất liệu
              <select value={material} onChange={(event) => { setMaterial(event.target.value); setPage(1); }} className="block w-full mt-2 p-2 rounded-lg border border-soft-silk-sand">
                <option value="">Tất cả chất liệu</option>
                {facets?.materials.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
          </div>

          <div className="flex flex-col gap-2.5 pt-3 border-t border-soft-silk-sand">
            <h3 className="font-label text-label-lg font-medium text-primary">Hộ kinh doanh / Xưởng</h3>
            {workshops.map((ws) => (
              <label key={ws.id} className="flex items-center gap-2.5 cursor-pointer font-body text-body-md text-on-surface">
                <input
                  type="checkbox"
                  checked={draftWorkshops.includes(ws.id)}
                  onChange={() => toggleItem(draftWorkshops, ws.id, setDraftWorkshops)}
                  className="w-4 h-4 rounded-sm border-soft-silk-sand accent-primary"
                />
                <span>{ws.shortName}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 pt-3 border-t border-soft-silk-sand">
            <h3 className="font-label text-label-lg font-medium text-primary">Khoảng giá (VND)</h3>
            {PRICE_OPTIONS.map((opt) => (
              <label key={opt.value} className="flex items-center gap-2.5 cursor-pointer font-body text-body-md text-on-surface">
                <input
                  type="checkbox"
                  checked={draftPrices.includes(opt.value)}
                  onChange={() => toggleItem(draftPrices, opt.value, setDraftPrices)}
                  className="w-4 h-4 rounded-sm border-soft-silk-sand accent-primary"
                />
                <span className="tabular-nums">{opt.label}</span>
              </label>
            ))}
          </div>

          <div className="pt-3 border-t border-soft-silk-sand flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={applyFilters}
              className="w-full py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium hover:opacity-90 transition-opacity shadow-[0_6px_18px_-4px_var(--color-shadow-accent-35)]"
            >
              Áp dụng
            </button>
            <button
              type="button"
              onClick={clearFilters}
              className="font-label text-label-md font-medium text-on-surface-muted hover:text-primary transition-colors py-1"
            >
              Xóa bộ lọc
            </button>
          </div>
        </aside>

        {/* Right Grid */}
        <div className="flex-1 w-full flex flex-col gap-gutter-xl">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md font-medium text-on-surface-muted tabular-nums">
              Hiển thị {items.length} sản phẩm
            </span>
          </div>

          {items.length === 0 && !loading ? (
            <div className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-12 text-center flex flex-col items-center gap-3">
              <p className="font-headline text-headline-sm font-semibold text-primary">
                Chưa tìm thấy sản phẩm phù hợp
              </p>
              <p className="font-body text-body-md text-on-surface-muted">
                Hãy thử bỏ bớt tiêu chí lọc hoặc tìm với từ khóa khác.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-2 px-5 py-2 rounded-full bg-primary text-on-primary font-label text-label-md font-medium"
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
              {items.map((product) => (
                <ProductCard key={product.id} product={product} detail={product.spec} onOpen={() => navigate({ path: '/san-pham/chi-tiet', productId: product.id })} onWorkshopOpen={() => navigate({ path: '/xuong-lua', workshopId: product.workshopId })} />
              ))}
            </div>
          )}

          {error && <p role="alert" className="text-status-rejected">{error}</p>}
          {loading && <p role="status" className="text-on-surface-muted">Đang tải sản phẩm...</p>}
          {hasMore && <button type="button" disabled={loading} onClick={() => void loadMore()}
            className="self-center px-7 py-3 rounded-full bg-accent text-on-accent disabled:opacity-50">Xem thêm sản phẩm</button>}
        </div>
      </section>
    </div>
  );
};
