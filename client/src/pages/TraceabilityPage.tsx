import React, { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { publicApi } from '../lib/publicApi';
import type { ProductionBatch } from '../types';

export const TraceabilityPage: React.FC = () => {
  const { route, navigate } = useApp();
  const [query, setQuery] = useState(route.batchCode || '');
  const [activeBatch, setActiveBatch] = useState<ProductionBatch | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!route.batchCode) return;
    setQuery(route.batchCode);
    let active = true;
    setLoading(true);
    setError(null);
    publicApi.batch(route.batchCode).then((batch) => { if (active) setActiveBatch(batch); })
      .catch((cause: unknown) => { if (active) { setActiveBatch(null); setError(cause instanceof Error ? cause.message : 'Không tìm thấy lô.'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [route.batchCode]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const code = query.trim();
    if (code) navigate({ path: '/truy-xuat', batchCode: code });
  };

  return (
    <main className="flex-1 min-w-0 max-w-[1440px] w-full mx-auto px-4 sm:px-gutter-xl py-section flex flex-col gap-gutter-xl">
      <div className="min-w-0 bg-champagne-cream rounded-3xl border border-soft-silk-sand p-gutter-lg sm:p-gutter-xl flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="min-w-0 max-w-2xl flex flex-col gap-2">
          <span className="self-start px-3.5 py-1 rounded-full bg-surface-elevated border border-soft-silk-sand font-label text-label-md font-medium text-primary">
            Truy xuất nguồn gốc công khai
          </span>
          <h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary">
            Nhật ký Lô Lụa Vạn Phúc
          </h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Nhập mã lô in trên tem sản phẩm để kiểm tra nguồn gốc tơ tằm, khung cửi và người trực tiếp dệt.
          </p>
        </div>

        <form onSubmit={handleSearch} className="w-full lg:w-auto min-w-0 flex flex-wrap sm:flex-nowrap items-center gap-2 lg:shrink-0">
          <div className="relative min-w-0 flex-1 sm:w-64">
            <Search className="w-4 h-4 text-on-surface-muted absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="VD: VP-2026-001"
              className="w-full pl-11 pr-4 py-2.5 rounded-full bg-surface-elevated border border-soft-silk-sand font-mono text-mono-sm text-primary"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium whitespace-nowrap"
          >
            Tra cứu
          </button>
        </form>
      </div>

      {/* Quick Batch Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-label text-label-md text-on-surface-muted mr-1">Lô công khai:</span>
        {(activeBatch ? [activeBatch] : []).map((b) => (
          <button
            key={b.code}
            type="button"
            onClick={() => {
              setQuery(b.code);
              navigate({ path: '/truy-xuat', batchCode: b.code });
            }}
            className={`px-4 py-1.5 rounded-full font-mono text-mono-sm tabular-nums transition-colors ${
              b.code === activeBatch?.code
                ? 'bg-primary text-on-primary'
                : 'bg-surface-elevated border border-soft-silk-sand text-primary hover:bg-champagne-cream'
            }`}
          >
            {b.code}
          </button>
        ))}
      </div>

      {loading && <p role="status">Đang tra cứu lô...</p>}
      {error && <p role="alert" className="text-status-pending-text">{error}</p>}
      {activeBatch && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Summary Card */}
          <div className="min-w-0 lg:col-span-4 bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)] flex flex-col gap-5">
            <div className="p-6 rounded-2xl bg-champagne-cream border border-soft-silk-sand flex flex-col items-center gap-3 text-center">
              <div className="w-24 h-24 rounded-2xl bg-surface-elevated border border-soft-silk-sand flex items-center justify-center text-primary">
                <img src={`/api/batches/${encodeURIComponent(activeBatch.code)}/qr?format=svg&size=256`} alt={`Mã QR lô ${activeBatch.code}`} loading="lazy" className="w-20 h-20" />
              </div>
              <span className="font-mono text-mono-sm font-medium text-primary tabular-nums">
                {activeBatch.code}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-approved-bg text-status-approved font-label text-label-md font-medium">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Đã xác thực nguồn gốc</span>
              </span>
            </div>

            <div className="min-w-0 flex flex-col gap-3 font-body text-body-md break-words">
              <div className="flex justify-between gap-3 pb-2 border-b border-soft-silk-sand">
                <span className="text-on-surface-muted">Sản phẩm</span>
                <button
                  type="button"
                  onClick={() => navigate({ path: '/san-pham/chi-tiet', productId: activeBatch.productId })}
                  className="font-medium text-primary hover:underline text-right"
                >
                  {activeBatch.productName}
                </button>
              </div>
              <div className="flex justify-between gap-3 pb-2 border-b border-soft-silk-sand">
                <span className="text-on-surface-muted">Xưởng sản xuất</span>
                <button
                  type="button"
                  onClick={() => navigate({ path: '/xuong-lua', workshopId: activeBatch.workshopId })}
                  className="font-medium text-primary hover:underline text-right"
                >
                  {activeBatch.workshopName}
                </button>
              </div>
              <div className="flex justify-between gap-3 pb-2 border-b border-soft-silk-sand">
                <span className="text-on-surface-muted">Ngày hoàn tất</span>
                <span className="font-mono text-mono-sm text-primary tabular-nums">{activeBatch.date}</span>
              </div>
              <div className="flex justify-between gap-3 pb-2 border-b border-soft-silk-sand">
                <span className="text-on-surface-muted">Quy mô lô</span>
                <span className="font-medium text-primary tabular-nums">{activeBatch.quantityLabel}</span>
              </div>
              <div className="flex justify-between gap-3 pb-2 border-b border-soft-silk-sand">
                <span className="text-on-surface-muted">Nguồn tơ</span>
                <span className="font-medium text-primary text-right">{activeBatch.originFiber}</span>
              </div>
              <div className="flex justify-between gap-3 pb-2 border-b border-soft-silk-sand">
                <span className="text-on-surface-muted">Khung cửi</span>
                <span className="font-medium text-primary text-right">{activeBatch.loomNumber}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-on-surface-muted">Xử lý màu</span>
                <span className="font-medium text-primary text-right">{activeBatch.dyeMethod}</span>
              </div>
            </div>
          </div>

          {/* Provenance Timeline */}
          <div className="min-w-0 lg:col-span-8 bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg sm:p-gutter-xl shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)] flex flex-col gap-6 break-words">
            <div>
              <h2 className="font-headline text-headline-md font-semibold text-primary">
                Nhật ký từng công đoạn sản xuất
              </h2>
              <p className="font-body text-body-md text-on-surface-muted mt-1">
                Mỗi bước được ghi nhận trực tiếp từ hộ sản xuất và kiểm duyệt bởi Hội Làng nghề Vạn Phúc.
              </p>
            </div>

            <div className="flex flex-col gap-4">
              {activeBatch.steps.map((step, index) => (
                <div
                  key={index}
                  className="p-4 rounded-2xl bg-surface border border-soft-silk-sand flex flex-col sm:flex-row gap-4"
                >
                  <div className="sm:w-32 shrink-0 flex sm:flex-col justify-between sm:justify-start gap-1">
                    <span className="font-mono text-mono-sm font-medium text-on-accent-container tabular-nums">
                      Bước {index + 1}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-muted tabular-nums">
                      {step.date}
                    </span>
                  </div>
                  <div className="flex-1 flex flex-col gap-1.5">
                    <h3 className="font-headline text-headline-sm font-semibold text-primary">
                      {step.title}
                    </h3>
                    <p className="font-body text-body-md text-on-surface">{step.note}</p>
                    {step.images?.length ? <div className="flex flex-wrap gap-2 pt-2">{step.images.map((url) => <img key={url} src={url} alt={`Ảnh công đoạn ${step.title}`} loading="lazy" className="w-24 h-24 object-cover rounded-lg" />)}</div> : null}
                    <p className="font-label text-label-md text-on-surface-muted flex flex-wrap items-center gap-2 pt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        {step.location}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Thực hiện: {step.artisan}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
