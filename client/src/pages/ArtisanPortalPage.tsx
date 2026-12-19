import React, { useState } from 'react';
import { PackagePlus, QrCode, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LOCAL_IMAGES } from '../data/mockData';
import type { ProductCategory } from '../types';

export const ArtisanPortalPage: React.FC = () => {
  const { navigate, user, rfqs, products, batches, replyRfq, addProduct, addBatch } = useApp();
  const [tab, setTab] = useState<'rfq' | 'products' | 'batches'>('rfq');
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [quotedPrice, setQuotedPrice] = useState('430.000 ₫/m');
  const [artisanReply, setArtisanReply] = useState('');

  // Add product form
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('vai-lua-van');
  const [newPrice, setNewPrice] = useState(480000);
  const [newSpec, setNewSpec] = useState('20 Momme');

  // Add batch form
  const [batchCode, setBatchCode] = useState(`VP-2026-0${Math.floor(30 + Math.random() * 60)}`);
  const [batchProductId, setBatchProductId] = useState(products[0].id);
  const [batchQty, setBatchQty] = useState('70 mét');

  if (!user || user.role !== 'artisan') {
    return (
      <main className="flex-1 max-w-2xl mx-auto px-4 py-20 text-center flex flex-col items-center gap-4">
        <span className="px-3.5 py-1 rounded-full bg-champagne-cream text-on-accent-container font-label text-label-md font-medium">
          Cổng Nghệ nhân · ARTISAN
        </span>
        <h1 className="font-display text-headline-lg font-semibold text-primary">
          Đăng nhập Cổng Nghệ nhân
        </h1>
        <p className="font-body text-body-md text-on-surface-muted max-w-md">
          Vui lòng đăng nhập bằng tài khoản xưởng dệt để quản lý sản phẩm, phát hành mã QR lô lụa và phản hồi yêu cầu báo giá.
        </p>
        <button
          type="button"
          onClick={() => navigate('/dang-nhap/artisan')}
          className="px-6 py-3 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium"
        >
          Đăng nhập Xưởng Nghệ nhân
        </button>
      </main>
    );
  }

  const handleSendReply = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    replyRfq(id, quotedPrice, artisanReply.trim() || 'Xưởng đảm bảo tiến độ giao hàng và tem truy xuất đầy đủ.');
    setReplyingId(null);
    setArtisanReply('');
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addProduct({
      name: newName.trim(),
      badgeText: newCategory === 'khan-lua' ? 'Khăn lụa' : newCategory === 'ao-dai-lua' ? 'Áo dài' : 'Lụa Vân',
      badgeVariant: 'primary',
      category: newCategory,
      workshopId: 'trieu-van-mao',
      workshopName: 'Xưởng Triệu Văn Mão',
      price: newPrice,
      priceUnit: `${newPrice.toLocaleString('vi-VN')} ₫/m`,
      moq: 'MOQ 25m',
      spec: newSpec,
      material: '100% Tơ tằm Vạn Phúc dệt tay',
      description: 'Sản phẩm mới cập nhật trực tiếp từ Cổng Nghệ nhân Xưởng Triệu Văn Mão.',
      image: LOCAL_IMAGES.silkVanIvory,
      fallbackImage: LOCAL_IMAGES.heroLoom,
      gallery: [
        { url: LOCAL_IMAGES.silkVanIvory, fallback: LOCAL_IMAGES.heroLoom, alt: newName.trim() },
      ],
      batchCodes: ['VP-2026-001'],
    });
    setNewName('');
  };

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === batchProductId) || products[0];
    addBatch({
      code: batchCode.trim(),
      productId: prod.id,
      productName: prod.name,
      workshopId: 'trieu-van-mao',
      workshopName: 'Xưởng Nghệ nhân Triệu Văn Mão',
      date: new Date().toLocaleDateString('vi-VN'),
      quantityLabel: batchQty,
      originFiber: '100% Tơ tằm Bảo Lộc cấp A',
      loomNumber: 'Khung cửi gỗ số 04',
      dyeMethod: 'Nhuộm thảo mộc tự nhiên',
      status: 'verified',
      steps: [
        {
          date: new Date().toLocaleDateString('vi-VN'),
          title: 'Khởi tạo lô sản xuất mới',
          location: 'Số 14 Phố Lụa, Vạn Phúc',
          artisan: user.name,
          note: `Phát hành mã QR công khai cho ${batchQty} ${prod.name}.`,
        },
      ],
    });
    setBatchCode(`VP-2026-0${Math.floor(30 + Math.random() * 65)}`);
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-gutter-xl py-section flex flex-col gap-gutter-xl">
      <div>
        <span className="font-label text-label-md font-medium text-on-accent-container">
          Xưởng Nghệ nhân Triệu Văn Mão · ARTISAN
        </span>
        <h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary mt-1">
          Không gian Vận hành Xưởng dệt
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'rfq' as const, label: `Báo giá sỉ (${rfqs.length})` },
          { id: 'products' as const, label: `Sản phẩm (${products.length})` },
          { id: 'batches' as const, label: `Lô sản xuất QR (${batches.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-5 py-2.5 rounded-full font-label text-label-md font-medium whitespace-nowrap transition-colors ${
              tab === item.id
                ? 'bg-primary text-on-primary'
                : 'bg-surface-elevated border border-soft-silk-sand text-primary hover:bg-champagne-cream'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'rfq' && (
        <div className="flex flex-col gap-4">
          {rfqs.map((r) => (
            <div key={r.id} className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-mono-sm text-primary tabular-nums">{r.id}</span>
                  <h2 className="font-headline text-headline-sm font-semibold text-primary">
                    {r.productName} · {r.quantity}
                  </h2>
                  <p className="font-body text-body-md text-on-surface-muted">
                    Khách hàng: {r.buyerName} ({r.buyerEmail}) · Giao trước {r.targetDate}
                  </p>
                </div>
                {r.status === 'pending' ? (
                  <button
                    type="button"
                    onClick={() => setReplyingId(replyingId === r.id ? null : r.id)}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-accent text-on-accent font-label text-label-md font-medium"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>Gửi báo giá</span>
                  </button>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-status-approved-bg text-status-approved font-label text-label-md font-medium">
                    Đã báo giá: {r.quotedPrice}
                  </span>
                )}
              </div>
              <p className="font-body text-body-md text-on-surface">{r.note}</p>

              {replyingId === r.id && (
                <form onSubmit={(e) => handleSendReply(e, r.id)} className="pt-3 border-t border-soft-silk-sand grid grid-cols-1 md:grid-cols-12 gap-3">
                  <input
                    type="text"
                    required
                    value={quotedPrice}
                    onChange={(e) => setQuotedPrice(e.target.value)}
                    placeholder="Đơn giá sỉ (VD: 430.000 ₫/m)"
                    className="md:col-span-4 rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
                  />
                  <input
                    type="text"
                    value={artisanReply}
                    onChange={(e) => setArtisanReply(e.target.value)}
                    placeholder="Ghi chú tiến độ dệt & giao hàng..."
                    className="md:col-span-6 rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
                  />
                  <button
                    type="submit"
                    className="md:col-span-2 rounded-full bg-primary text-on-primary font-label text-label-md font-medium py-2.5"
                  >
                    Xác nhận
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <form
            onSubmit={handleCreateProduct}
            className="lg:col-span-4 bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg flex flex-col gap-4"
          >
            <h2 className="font-headline text-headline-sm font-semibold text-primary flex items-center gap-2">
              <PackagePlus className="w-5 h-5 text-accent" aria-hidden="true" />
              <span>Đăng sản phẩm mới</span>
            </h2>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Tên sản phẩm lụa"
              className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
              className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
            >
              <option value="vai-lua-van">Vải lụa Vân</option>
              <option value="khan-lua">Khăn lụa tơ tằm</option>
              <option value="ao-dai-lua">Áo dài lụa</option>
              <option value="ca-vat-lua">Cà vạt lụa</option>
            </select>
            <input
              type="number"
              required
              min={100000}
              step={10000}
              value={newPrice}
              onChange={(e) => setNewPrice(Number(e.target.value))}
              className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md tabular-nums"
            />
            <input
              type="text"
              value={newSpec}
              onChange={(e) => setNewSpec(e.target.value)}
              placeholder="Thông số (VD: 20 Momme)"
              className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
            />
            <button
              type="submit"
              className="py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium"
            >
              Đăng lên danh mục
            </button>
          </form>

          <div className="lg:col-span-8 flex flex-col gap-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-headline text-title-md font-semibold text-primary">{p.name}</h3>
                  <p className="font-body text-body-md text-on-surface-muted tabular-nums">
                    {p.priceUnit} · {p.spec} · {p.workshopName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ path: '/san-pham/chi-tiet', productId: p.id })}
                  className="font-label text-label-md font-medium text-primary hover:underline shrink-0"
                >
                  Xem →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'batches' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <form
            onSubmit={handleCreateBatch}
            className="lg:col-span-4 bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg flex flex-col gap-4"
          >
            <h2 className="font-headline text-headline-sm font-semibold text-primary flex items-center gap-2">
              <QrCode className="w-5 h-5 text-accent" aria-hidden="true" />
              <span>Phát hành mã lô QR</span>
            </h2>
            <input
              type="text"
              required
              value={batchCode}
              onChange={(e) => setBatchCode(e.target.value)}
              className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-mono text-mono-sm"
            />
            <select
              value={batchProductId}
              onChange={(e) => setBatchProductId(e.target.value)}
              className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={batchQty}
              onChange={(e) => setBatchQty(e.target.value)}
              placeholder="Sản lượng (VD: 70 mét)"
              className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
            />
            <button
              type="submit"
              className="py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium"
            >
              Tạo lô truy xuất
            </button>
          </form>

          <div className="lg:col-span-8 flex flex-col gap-3">
            {batches.map((b) => (
              <div
                key={b.code}
                className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <span className="font-mono text-mono-sm font-medium text-primary tabular-nums">{b.code}</span>
                  <h3 className="font-headline text-title-md font-semibold text-primary">
                    {b.productName} · {b.quantityLabel}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-muted tabular-nums">
                    Ngày SX: {b.date} · {b.loomNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ path: '/truy-xuat', batchCode: b.code })}
                  className="px-4 py-1.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md font-medium whitespace-nowrap"
                >
                  Xem nhật ký QR →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
};
