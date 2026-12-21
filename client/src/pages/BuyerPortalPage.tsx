import React, { useState } from 'react';
import { Check, FileText, Plus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const BuyerPortalPage: React.FC = () => {
  const { navigate, user, products, workshops, rfqs, visits, addRfq, acceptRfq, showToast } = useApp();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState(products[0].id);
  const [quantity, setQuantity] = useState('60 mét');
  const [targetDate, setTargetDate] = useState('2027-01-30');
  const [note, setNote] = useState('');

  if (!user) {
    return (
      <main className="flex-1 max-w-2xl mx-auto px-4 py-20 text-center flex flex-col items-center gap-4">
        <span className="px-3.5 py-1 rounded-full bg-champagne-cream text-on-accent-container font-label text-label-md font-medium">
          Khách mua sỉ · BUYER
        </span>
        <h1 className="font-display text-headline-lg font-semibold text-primary">
          Đăng nhập để quản lý Yêu cầu Báo giá Sỉ
        </h1>
        <p className="font-body text-body-md text-on-surface-muted max-w-md">
          Vui lòng đăng nhập hoặc đăng ký tài khoản đối tác mua sỉ để gửi RFQ và theo dõi phản hồi trực tiếp từ các xưởng lụa Vạn Phúc.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/dang-nhap/buyer')}
            className="px-6 py-3 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium"
          >
            Đăng nhập Khách mua sỉ
          </button>
          <button
            type="button"
            onClick={() => navigate('/dang-ky')}
            className="px-6 py-3 rounded-full border border-soft-silk-sand bg-surface-elevated text-primary font-label text-label-lg font-medium"
          >
            Đăng ký tài khoản mới
          </button>
        </div>
      </main>
    );
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const product = products.find((p) => p.id === selectedProductId) || products[0];
    const ws = workshops.find((w) => w.id === product.workshopId) || workshops[0];
    const created = addRfq({
      productId: product.id,
      productName: product.name,
      workshopId: ws.id,
      workshopName: ws.name,
      buyerName: user.name,
      buyerEmail: user.email,
      quantity,
      targetDate: targetDate.split('-').reverse().join('/'),
      note: note.trim() || 'Đề nghị báo giá sỉ và gửi mẫu vải đối chiếu.',
    });
    setCreateOpen(false);
    setNote('');
    showToast(`Đã gửi yêu cầu báo giá ${created.id}.`);
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-gutter-xl py-section flex flex-col gap-gutter-xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-label text-label-md font-medium text-on-accent-container">
            Không gian Khách mua sỉ · {user.name}
          </span>
          <h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary mt-1">
            Yêu cầu Báo giá Sỉ (RFQ)
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium shadow-sm whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tạo yêu cầu báo giá mới</span>
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg">
        <div className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg">
          <span className="font-label text-label-md text-on-surface-muted">Tổng yêu cầu RFQ</span>
          <p className="font-display text-headline-lg font-bold text-primary mt-1 tabular-nums">{rfqs.length}</p>
        </div>
        <div className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg">
          <span className="font-label text-label-md text-on-surface-muted">Đã có báo giá từ xưởng</span>
          <p className="font-display text-headline-lg font-bold text-status-approved mt-1 tabular-nums">
            {rfqs.filter((r) => r.status === 'quoted' || r.status === 'accepted').length}
          </p>
        </div>
        <div className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg">
          <span className="font-label text-label-md text-on-surface-muted">Lịch hẹn thăm xưởng</span>
          <p className="font-display text-headline-lg font-bold text-on-accent-container mt-1 tabular-nums">
            {visits.length}
          </p>
        </div>
      </div>

      {/* RFQ List */}
      <div className="flex flex-col gap-4">
        {rfqs.map((r) => (
          <article
            key={r.id}
            className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg flex flex-col gap-4 shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-mono-sm font-medium text-primary tabular-nums">{r.id}</span>
                  <span
                    className={`px-3 py-0.5 rounded-full font-label text-label-md font-medium ${
                      r.status === 'accepted'
                        ? 'bg-status-approved-bg text-status-approved'
                        : r.status === 'quoted'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-status-pending-bg text-status-pending-text'
                    }`}
                  >
                    {r.status === 'accepted'
                      ? 'Đã xác nhận đơn'
                      : r.status === 'quoted'
                      ? 'Xưởng đã chào giá'
                      : 'Đang chờ xưởng phản hồi'}
                  </span>
                </div>
                <h2 className="font-headline text-headline-sm font-semibold text-primary mt-1.5">
                  {r.productName} · <span className="tabular-nums">{r.quantity}</span>
                </h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  {r.workshopName} · Ngày cần giao: <span className="tabular-nums">{r.targetDate}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate({ path: '/san-pham/chi-tiet', productId: r.productId })}
                className="font-label text-label-md font-medium text-primary hover:underline"
              >
                Xem sản phẩm →
              </button>
            </div>

            <p className="font-body text-body-md text-on-surface bg-surface rounded-xl border border-soft-silk-sand p-3.5">
              {r.note}
            </p>

            {r.quotedPrice && (
              <div className="rounded-xl bg-champagne-cream border border-soft-silk-sand p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md font-medium text-on-accent-container inline-flex items-center gap-1.5">
                    <FileText className="w-4 h-4" aria-hidden="true" />
                    Phản hồi từ xưởng: {r.quotedPrice}
                  </span>
                  {r.artisanReply && (
                    <p className="font-body text-body-md text-on-surface">{r.artisanReply}</p>
                  )}
                </div>
                {r.status === 'quoted' && (
                  <button
                    type="button"
                    onClick={() => acceptRfq(r.id)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-accent text-on-accent font-label text-label-md font-medium whitespace-nowrap shrink-0"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Chấp nhận báo giá</span>
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Create RFQ Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg bg-surface-elevated rounded-3xl border border-soft-silk-sand p-gutter-xl shadow-2xl flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-headline-md font-semibold text-primary">
                Tạo yêu cầu báo giá sỉ
              </h2>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setCreateOpen(false)}
                className="w-9 h-9 rounded-full bg-champagne-cream flex items-center justify-center text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-lg font-medium">Chọn dòng sản phẩm</label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.workshopName} ({p.priceUnit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="font-label text-label-lg font-medium">Số lượng</label>
                  <input
                    type="text"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-label text-label-lg font-medium">Ngày cần giao</label>
                  <input
                    type="date"
                    required
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-lg font-medium">Yêu cầu thêm</label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Sắc độ màu, yêu cầu gửi mẫu vải thử..."
                  className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-soft-silk-sand bg-surface text-primary font-label text-label-md font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium"
                >
                  Gửi yêu cầu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};
