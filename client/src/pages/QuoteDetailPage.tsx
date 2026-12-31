import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ApiError } from '../lib/api';
import { formatMoney, formatUnit, mockQuoteDetail, QUOTE_STATUS_LABELS } from '../lib/quoteUi';
import { quotesApi, type QuoteDetail, type QuoteStatus } from '../lib/quotesApi';

const PROGRESS: QuoteStatus[] = ['DRAFT', 'SENT', 'BIDDING', 'ACCEPTED', 'IN_PRODUCTION', 'DELIVERED'];

export const QuoteDetailPage: React.FC = () => {
  const { route, navigate, user, rfqs } = useApp();
  const code = route.quoteCode || '';
  const [quote, setQuote] = useState<QuoteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [demo, setDemo] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelForm, setShowCancelForm] = useState(false);

  const load = useCallback(async () => {
    if (!code || !user) return;
    setLoading(true);
    setError(null);
    setConflict(false);
    try {
      setQuote(await quotesApi.detail(code));
      setDemo(false);
    } catch (cause) {
      const sample = rfqs.find((rfq) => rfq.id === code);
      if (cause instanceof ApiError && cause.status === 404 && sample) {
        setQuote(mockQuoteDetail(sample));
        setDemo(true);
      } else {
        setQuote(null);
        setError(cause instanceof Error ? cause.message : 'Không tải được yêu cầu.');
      }
    } finally {
      setLoading(false);
    }
  }, [code, user, rfqs]);

  useEffect(() => { void load(); }, [load]);

  const changeStatus = async (action: 'send' | 'accept' | 'cancel' | 'confirm-delivery', bidId?: number) => {
    if (!quote || demo) return;
    setBusy(true);
    setError(null);
    setConflict(false);
    try {
      const result = action === 'send' ? await quotesApi.send(quote.code, quote.version)
        : action === 'accept' ? await quotesApi.accept(quote.code, bidId!, quote.version)
        : action === 'cancel' ? await quotesApi.cancel(quote.code, quote.version, cancelReason.trim())
        : await quotesApi.confirmDelivery(quote.code, quote.version);
      setQuote(result);
      setShowCancelForm(false);
      setCancelReason('');
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) {
        setConflict(true);
        setError('Yêu cầu đã thay đổi, hãy tải lại.');
      } else {
        setError(cause instanceof Error ? cause.message : 'Không thực hiện được thao tác.');
      }
    } finally {
      setBusy(false);
    }
  };

  if (!user) return <main className="flex-1 p-8 text-center"><button type="button" onClick={() => navigate('/dang-nhap')} className="text-on-accent-container underline">Đăng nhập để xem yêu cầu</button></main>;
  const progressIndex = quote ? PROGRESS.indexOf(quote.status) : -1;

  return <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-gutter-xl py-section flex flex-col gap-gutter-lg">
    <button type="button" onClick={() => navigate('/buyer/bao-gia')} className="self-start font-label text-on-accent-container hover:underline">← Yêu cầu của tôi</button>
    {loading && <p className="text-on-surface-muted">Đang tải yêu cầu...</p>}
    {error && <div role="alert" className="rounded-xl bg-status-rejected-bg p-4 text-status-rejected flex flex-wrap gap-3 items-center">{error}<button type="button" onClick={() => void load()} className="underline">{conflict ? 'Tải lại dữ liệu mới' : 'Thử lại'}</button></div>}
    {quote && <>
      <header className="flex flex-wrap justify-between items-start gap-4"><div><span className="font-mono text-mono-sm text-on-surface-muted">{quote.code}</span><h1 className="font-display text-headline-lg font-bold text-primary">{quote.title}</h1><p className="font-body text-on-surface-muted">{quote.quantity} {formatUnit(quote.unit)} · Cần hàng {quote.neededBy}</p></div><span className="rounded-full bg-primary-container px-4 py-2 text-on-primary-container font-label">{QUOTE_STATUS_LABELS[quote.status]}</span></header>
      {demo && <p className="rounded-xl bg-champagne-cream border border-soft-silk-sand p-3 text-on-surface-muted">Đang xem dữ liệu mẫu. Thao tác chấp nhận cần API báo giá.</p>}
      <section className="rounded-2xl bg-surface-elevated border border-soft-silk-sand p-gutter-lg grid gap-4"><h2 className="font-headline text-headline-sm font-semibold text-primary">Tiến trình yêu cầu</h2><ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">{PROGRESS.map((status, index) => <li key={status} className={`rounded-xl p-3 font-label text-label-md ${progressIndex >= index && quote.status !== 'CANCELLED' ? 'bg-status-approved-bg text-status-approved' : 'bg-surface text-on-surface-muted'}`}>{index + 1}. {QUOTE_STATUS_LABELS[status]}</li>)}</ol>{quote.status === 'CANCELLED' && <p className="text-status-rejected">Yêu cầu đã hủy.</p>}</section>
      {quote.viewerRole === 'OWNER' && !demo && <section className="flex flex-wrap gap-3 items-start">
        {['DRAFT', 'SENT', 'BIDDING'].includes(quote.status) && !showCancelForm &&
          <button type="button" disabled={busy || conflict} onClick={() => setShowCancelForm(true)}
            className="rounded-full border border-status-rejected px-5 py-2.5 text-status-rejected disabled:opacity-50">Hủy yêu cầu</button>}
        {showCancelForm && <form onSubmit={(event) => { event.preventDefault(); void changeStatus('cancel'); }} className="w-full max-w-lg grid gap-3 rounded-2xl border border-soft-silk-sand bg-surface-elevated p-4">
          <label htmlFor="cancel-reason" className="font-label text-primary">Lý do hủy</label>
          <textarea id="cancel-reason" value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} minLength={5} maxLength={500} required rows={3}
            className="w-full rounded-xl border border-soft-silk-sand p-3" />
          <div className="flex gap-3"><button type="submit" disabled={busy || conflict || cancelReason.trim().length < 5} className="rounded-full bg-status-rejected px-5 py-2 text-white disabled:opacity-50">Xác nhận hủy</button>
            <button type="button" onClick={() => setShowCancelForm(false)} className="text-primary underline">Giữ yêu cầu</button></div>
        </form>}
        {quote.status === 'IN_PRODUCTION' && <button type="button" disabled={busy || conflict}
          onClick={() => void changeStatus('confirm-delivery')} className="rounded-full bg-accent px-5 py-2.5 text-on-accent disabled:opacity-50">Xác nhận đã nhận hàng</button>}
      </section>}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg"><div className="rounded-2xl bg-surface-elevated border border-soft-silk-sand p-gutter-lg grid gap-3"><h2 className="font-headline text-headline-sm font-semibold text-primary">Thông tin yêu cầu</h2><p className="font-body text-on-surface whitespace-pre-wrap">{quote.description}</p><p>Danh mục: {quote.category?.name}</p><p>Hạn chào giá: {quote.biddingClosesAt ? new Date(quote.biddingClosesAt).toLocaleString('vi-VN') : '—'}</p><p>Ngân sách: {quote.budgetMax == null ? 'Không công bố' : formatMoney(quote.budgetMax)}</p>{quote.deliveryAddress && <p>Giao tới: {quote.deliveryAddress}</p>}{quote.status === 'DRAFT' && quote.viewerRole === 'OWNER' && <button type="button" disabled={busy || demo} onClick={() => void changeStatus('send')} className="justify-self-start rounded-full bg-accent px-5 py-2.5 text-on-accent disabled:opacity-50">Gửi yêu cầu</button>}</div><div className="rounded-2xl bg-surface-elevated border border-soft-silk-sand p-gutter-lg grid gap-3"><h2 className="font-headline text-headline-sm font-semibold text-primary">Nhật ký trạng thái</h2>{quote.history?.length ? <ol className="grid gap-3">{quote.history.map((item, index) => <li key={`${item.createdAt}-${index}`} className="border-l-2 border-accent pl-3"><strong>{QUOTE_STATUS_LABELS[item.toStatus]}</strong><p className="text-on-surface-muted text-body-md">{item.actorName || 'Hệ thống'} · {new Date(item.createdAt).toLocaleString('vi-VN')}</p>{item.note && <p>{item.note}</p>}</li>)}</ol> : <p className="text-on-surface-muted">Chưa có nhật ký.</p>}</div></section>
      <section className="rounded-2xl bg-surface-elevated border border-soft-silk-sand p-gutter-lg grid gap-4"><h2 className="font-headline text-headline-sm font-semibold text-primary">So sánh giá chào ({quote.bids?.length || 0})</h2>{quote.bids?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left font-body text-body-md"><thead className="border-b border-soft-silk-sand"><tr><th className="p-3">Xưởng</th><th className="p-3">Đơn giá</th><th className="p-3">Tổng giá</th><th className="p-3">Ngày giao</th><th className="p-3">Trạng thái</th><th className="p-3">Thao tác</th></tr></thead><tbody>{[...quote.bids].sort((a, b) => a.totalPrice - b.totalPrice).map((bid) => <tr key={bid.id} className="border-b border-soft-silk-sand"><td className="p-3">{bid.workshop.name}{bid.note && <p className="text-on-surface-muted">{bid.note}</p>}</td><td className="p-3 tabular-nums">{formatMoney(bid.unitPrice)}</td><td className="p-3 tabular-nums">{formatMoney(bid.totalPrice)}</td><td className="p-3">{bid.deliveryDate || '—'}</td><td className="p-3">{bid.status}</td><td className="p-3">{quote.viewerRole === 'OWNER' && quote.status === 'BIDDING' && bid.status === 'SUBMITTED' && <button type="button" disabled={busy || demo || conflict} onClick={() => void changeStatus('accept', bid.id)} className="rounded-full bg-accent px-4 py-2 text-on-accent disabled:opacity-50">Chấp nhận</button>}</td></tr>)}</tbody></table></div> : <p className="text-on-surface-muted">Chưa có giá chào.</p>}</section>
      <section className="rounded-2xl bg-surface-elevated border border-soft-silk-sand p-gutter-lg grid gap-3"><h2 className="font-headline text-headline-sm font-semibold text-primary">Các lô gắn vào đơn</h2>{quote.batches?.length ? <ul className="grid gap-2">{quote.batches.map((batch) => <li key={batch.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface p-3"><span>{batch.name} · <span className="font-mono">{batch.code}</span></span><button type="button" onClick={() => navigate({ path: '/truy-xuat', batchCode: batch.code })} className="text-on-accent-container hover:underline">Xem nhật ký lô →</button></li>)}</ul> : <p className="text-on-surface-muted">Chưa gắn lô sản xuất.</p>}</section>
    </>}
  </main>;
};
