import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { QuoteWizard } from '../components/QuoteWizard';
import { useApp } from '../context/AppContext';
import { ApiError } from '../lib/api';
import { mockQuoteSummary, QUOTE_STATUS_LABELS, formatUnit } from '../lib/quoteUi';
import { quotesApi, type QuoteStatus, type QuoteSummary } from '../lib/quotesApi';

type Filter = QuoteStatus | 'ALL';
const FILTERS: Filter[] = ['ALL', 'DRAFT', 'SENT', 'BIDDING', 'ACCEPTED', 'IN_PRODUCTION', 'DELIVERED', 'CANCELLED'];

export const BuyerPortalPage: React.FC = () => {
  const { navigate, user, rfqs } = useApp();
  const [filter, setFilter] = useState<Filter>('ALL');
  const [quotes, setQuotes] = useState<QuoteSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [demo, setDemo] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    if (user?.role !== 'buyer') return;
    setLoading(true);
    setError(null);
    try {
      setQuotes(await quotesApi.list(filter === 'ALL' ? undefined : filter));
      setDemo(false);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        setQuotes(rfqs.map(mockQuoteSummary).filter((quote) => filter === 'ALL' || quote.status === filter));
        setDemo(true);
      } else {
        setError(cause instanceof Error ? cause.message : 'Không tải được yêu cầu.');
      }
    } finally {
      setLoading(false);
    }
  }, [user?.role, filter, rfqs]);

  useEffect(() => { void load(); }, [load]);

  if (!user || user.role !== 'buyer') return <main className="flex-1 max-w-2xl mx-auto px-4 py-20 text-center grid gap-4"><h1 className="font-display text-headline-lg text-primary">Đăng nhập tài khoản khách mua sỉ</h1><button type="button" onClick={() => navigate('/dang-nhap')} className="text-on-accent-container underline">Đi tới đăng nhập</button></main>;

  return <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-gutter-xl py-section flex flex-col gap-gutter-lg">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><span className="font-label text-on-accent-container">Không gian khách mua sỉ · {user.name}</span><h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary">Yêu cầu của tôi</h1></div><button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-accent text-on-accent font-label font-medium"><Plus className="w-4 h-4" />Tạo yêu cầu</button></div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo trạng thái">{FILTERS.map((status) => <button type="button" key={status} onClick={() => setFilter(status)} aria-pressed={filter === status} className={`px-4 py-2 rounded-full font-label text-label-md font-medium ${filter === status ? 'bg-primary text-on-primary' : 'bg-surface-elevated border border-soft-silk-sand text-primary'}`}>{status === 'ALL' ? 'Tất cả' : QUOTE_STATUS_LABELS[status]}</button>)}</div>
    {demo && <p className="rounded-xl bg-champagne-cream border border-soft-silk-sand p-3 text-on-surface-muted">Đang xem dữ liệu mẫu. API báo giá chưa có trên máy chủ hiện tại; tạo và chấp nhận yêu cầu cần API thật.</p>}
    {error && <div role="alert" className="rounded-xl bg-status-rejected-bg p-4 text-status-rejected">{error} <button type="button" onClick={() => void load()} className="underline">Thử lại</button></div>}
    {loading ? <p className="text-on-surface-muted">Đang tải yêu cầu...</p> : quotes.length === 0 ? <p className="rounded-2xl bg-surface-elevated border border-soft-silk-sand p-8 text-center text-on-surface-muted">Không có yêu cầu nào ở trạng thái này.</p> : <div className="grid gap-4">{quotes.map((quote) => <article key={quote.code} className="rounded-2xl bg-surface-elevated border border-soft-silk-sand p-gutter-lg flex flex-wrap items-center justify-between gap-4"><div className="grid gap-1"><span className="font-mono text-mono-sm text-on-surface-muted">{quote.code}</span><h2 className="font-headline text-headline-sm font-semibold text-primary">{quote.title}</h2><p className="font-body text-body-md text-on-surface-muted">{quote.quantity} {formatUnit(quote.unit)} · Cần hàng {quote.neededBy} · {quote.bidCount ?? 0} giá chào</p></div><div className="flex flex-wrap items-center gap-3"><span className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md">{QUOTE_STATUS_LABELS[quote.status]}</span><button type="button" onClick={() => navigate({ path: '/buyer/bao-gia/chi-tiet', quoteCode: quote.code })} className="font-label font-medium text-on-accent-container hover:underline">Xem chi tiết →</button></div></article>)}</div>}
    {createOpen && <QuoteWizard email={user.email} apiAvailable={!demo} onClose={() => setCreateOpen(false)} onDone={(code) => { setCreateOpen(false); navigate({ path: '/buyer/bao-gia/chi-tiet', quoteCode: code }); }} />}
  </main>;
};
