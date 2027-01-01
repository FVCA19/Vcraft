import React, { useState, useEffect } from 'react';
import { Check, FileText, QrCode } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SilkImage } from '../components/SilkImage';
import { formatVnd } from '../data/mockData';
import { publicApi } from '../lib/publicApi';
import type { ProductionBatch } from '../types';

export const ProductDetailPage: React.FC = () => {
  const { route, navigate, products, workshops, user, showToast } = useApp();
  const product = products.find((p) => p.id === route.productId) || products[0];
  const workshop = workshops.find((w) => w.id === product.workshopId) || workshops[0];
  const [productBatches, setProductBatches] = useState<ProductionBatch[]>([]);

  const [selectedThumbIdx, setSelectedThumbIdx] = useState(0);
  const [tracePreviewCode, setTracePreviewCode] = useState<string | null>(null);

  useEffect(() => {
    setSelectedThumbIdx(0);
    setTracePreviewCode(null);
  }, [product.id]);

  useEffect(() => {
    let active = true;
    if (product.batchCodes.length === 0) { setProductBatches([]); return; }
    Promise.all(product.batchCodes.map((code) => publicApi.batch(code))).then((rows) => {
      if (active) setProductBatches(rows);
    }).catch(() => { if (active) setProductBatches([]); });
    return () => { active = false; };
  }, [product.batchCodes.join(',')]);

  const activeImage = product.gallery[selectedThumbIdx] || {
    url: product.image,
    fallback: product.fallbackImage,
    alt: product.name,
  };

  const handleRfqClick = () => {
    if (!user) {
      showToast('Vui lòng đăng nhập tài khoản Khách mua sỉ (Buyer) để gửi báo giá.');
      navigate('/dang-nhap');
      return;
    }
    if (user.role !== 'buyer') { showToast('Chỉ tài khoản khách mua sỉ mới tạo được yêu cầu báo giá.'); return; }
    navigate('/buyer/bao-gia');
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="font-label text-label-md font-medium text-on-surface-muted flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => navigate('/')} className="hover:text-primary transition-colors">
          Trang chủ
        </button>
        <span aria-hidden="true">/</span>
        <button type="button" onClick={() => navigate('/san-pham')} className="hover:text-primary transition-colors">
          Sản phẩm lụa
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-primary">{product.name}</span>
      </nav>

      {/* 2-Column Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left Gallery */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-soft-silk-sand bg-surface-elevated shadow-[0_14px_36px_-12px_var(--color-shadow-sand-14)]">
            <SilkImage
              src={activeImage.url}
              fallbackSrc={activeImage.fallback}
              alt={activeImage.alt}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="grid grid-cols-4 gap-gutter-md">
            {product.gallery.map((thumb, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedThumbIdx(idx)}
                className={`aspect-[4/3] rounded-xl overflow-hidden transition-all ${
                  idx === selectedThumbIdx
                    ? 'border-2 border-accent shadow-sm'
                    : 'border border-soft-silk-sand hover:border-primary'
                }`}
              >
                <SilkImage
                  src={thumb.url}
                  fallbackSrc={thumb.fallback}
                  alt={thumb.alt}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right Product Details */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm">
            <span className="self-start px-3.5 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md font-medium">
              {product.badgeText}
            </span>
            <h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary text-balance">
              {product.name}
            </h1>
            <div className="flex flex-wrap items-baseline gap-2.5 pt-1">
              <span className="font-headline text-headline-md font-semibold text-on-accent-container tabular-nums">
                {formatVnd(product.price)} / {product.priceUnit.includes('/m') ? 'mét' : 'bộ'}
              </span>
              <span className="font-label text-label-md font-medium text-on-surface-muted tabular-nums">
                · Giá sỉ tham khảo ({product.moq})
              </span>
            </div>
            <p className="font-body text-body-md text-primary/90 font-medium">{product.material}</p>
            <p className="font-body text-body-lg text-on-surface-muted text-pretty pt-1">
              {product.description}
            </p>
          </div>

          {/* Artisan Workshop Card */}
          <div className="bg-champagne-cream rounded-2xl border border-soft-silk-sand p-gutter-lg flex flex-col gap-gutter-md shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)]">
            <div className="flex items-center gap-gutter-md">
              <SilkImage
                src={workshop.avatar}
                fallbackSrc={workshop.avatarFallback}
                alt={workshop.artisanName}
                className="w-14 h-14 rounded-full object-cover border-2 border-surface-elevated shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-headline text-headline-sm font-semibold text-primary">
                    {workshop.name}
                  </h2>
                  {workshop.verified && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-status-approved-bg text-status-approved font-label text-label-md font-medium">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Đã xác thực</span>
                    </span>
                  )}
                </div>
                <p className="font-body text-body-md text-on-surface-muted mt-0.5">
                  {workshop.address}
                </p>
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={() => navigate({ path: '/xuong-lua', workshopId: workshop.id })}
                className="inline-flex items-center justify-center px-5 py-2 rounded-full bg-surface-elevated border border-soft-silk-sand font-label text-label-md font-medium text-primary hover:bg-surface transition-colors"
              >
                Xem hồ sơ xưởng
              </button>
            </div>
          </div>

          {/* Public Production Batches Card */}
          <div className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg flex flex-col gap-gutter-md shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-headline-sm font-semibold text-primary">
                Các lô sản xuất công khai
              </h2>
              <span className="font-label text-label-md font-medium text-status-approved">
                Truy xuất minh bạch
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {productBatches.map((batch) => (
                <div
                  key={batch.code}
                  className="p-3 rounded-xl bg-surface border border-soft-silk-sand flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-mono text-mono-sm text-primary tabular-nums">
                      Lô {batch.code} • Ngày SX: {batch.date} • {batch.quantityLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTracePreviewCode(batch.code);
                      navigate({ path: '/truy-xuat', batchCode: batch.code });
                    }}
                    className="self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Quét / Xem nhật ký</span>
                  </button>
                </div>
              ))}
            </div>

            {tracePreviewCode && (
              <p className="font-body text-body-md text-primary bg-primary-container px-3.5 py-2 rounded-xl">
                Đang mở nhật ký nguồn gốc lô {tracePreviewCode}.
              </p>
            )}
          </div>

          {/* Primary CTA */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={handleRfqClick}
              className="w-full inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium hover:opacity-90 transition-opacity duration-200 shadow-[0_10px_24px_-6px_var(--color-shadow-accent-42)]"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>Yêu cầu báo giá sỉ</span>
            </button>
            <p className="text-center font-label text-label-md text-on-surface-muted">
              {user
                ? `Đang đăng nhập với tên ${user.name} (${user.label}).`
                : 'Cần đăng nhập tài khoản Người mua (Buyer) để gửi yêu cầu báo giá trực tiếp tới xưởng.'}
            </p>
          </div>
        </div>
      </section>

    </main>
  );
};
