import React, { useState } from 'react';
import { BadgeCheck, Check, MapPin, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SilkImage } from '../components/SilkImage';
import { thumbnailForImage } from '../lib/images';
import type { Product } from '../types';

function badgeStyle(variant: Product['badgeVariant']) {
  switch (variant) {
    case 'accent':
      return 'bg-accent-container text-on-accent-container';
    case 'pending':
      return 'bg-status-pending-bg text-status-pending-text';
    case 'approved':
      return 'bg-status-approved-bg text-status-approved';
    default:
      return 'bg-primary-container text-on-primary-container';
  }
}

export const WorkshopProfilePage: React.FC = () => {
  const { route, navigate, workshops, products, addVisitBooking, showToast } = useApp();
  const activeWorkshop =
    workshops.find((w) => w.id === route.workshopId) || workshops[0];

  const workshopProducts = products.filter((p) => p.workshopId === activeWorkshop.id);
  const displayedProducts =
    workshopProducts.length >= 3
      ? workshopProducts.slice(0, 3)
      : [...workshopProducts, ...products.filter((p) => p.workshopId !== activeWorkshop.id)].slice(
          0,
          3
        );

  const [bookingOpen, setBookingOpen] = useState(false);
  const [visitorName, setVisitorName] = useState('');
  const [phone, setPhone] = useState('');
  const [visitDate, setVisitDate] = useState('2026-12-26');
  const [guests, setGuests] = useState(4);
  const [note, setNote] = useState('');

  const handleBookVisit = (e: React.FormEvent) => {
    e.preventDefault();
    addVisitBooking({
      workshopId: activeWorkshop.id,
      workshopName: activeWorkshop.name,
      visitorName: visitorName.trim() || 'Khách tham quan',
      phone: phone.trim(),
      date: visitDate.split('-').reverse().join('/'),
      guests,
      note: note.trim(),
    });
    setBookingOpen(false);
    setVisitorName('');
    setPhone('');
    setNote('');
    showToast(`Đã xác nhận lịch hẹn thăm ${activeWorkshop.shortName}.`);
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Breadcrumb + Workshop Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="font-label text-label-md font-medium text-on-surface-muted flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => navigate('/')} className="hover:text-primary transition-colors">
            Trang chủ
          </button>
          <span aria-hidden="true">/</span>
          <button type="button" onClick={() => navigate('/ban-do')} className="hover:text-primary transition-colors">
            Xưởng lụa
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-primary">{activeWorkshop.name}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          {workshops.map((w) => {
            const active = w.id === activeWorkshop.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => navigate({ path: '/xuong-lua', workshopId: w.id })}
                className={`px-3.5 py-1.5 rounded-full font-label text-label-md font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-elevated border border-soft-silk-sand text-on-surface-muted hover:text-primary hover:bg-champagne-cream'
                }`}
              >
                {w.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Flowing Silk Cover Header */}
      <section className="bg-surface-elevated rounded-3xl border border-soft-silk-sand overflow-hidden shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)]">
        <div className="relative h-64 lg:h-80 bg-primary">
          <SilkImage
            src={activeWorkshop.coverImage}
            fallbackSrc={activeWorkshop.coverFallback}
            alt={`Không gian khung cửi tại ${activeWorkshop.name}`}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-primary/65 via-primary/20 to-transparent" />
          <svg
            viewBox="0 0 1440 72"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-12 -mb-px"
            aria-hidden="true"
          >
            <path
              d="M0,24 C420,76 980,0 1440,42 L1440,72 L0,72 Z"
              fill="var(--color-surface-elevated)"
            />
          </svg>
        </div>

        <div className="px-gutter-lg sm:px-gutter-xl pb-gutter-xl pt-2 flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
          <div className="flex flex-col sm:flex-row sm:items-end gap-gutter-lg">
            <SilkImage
              src={activeWorkshop.avatar}
              fallbackSrc={activeWorkshop.avatarFallback}
              alt={activeWorkshop.artisanName}
              className="w-28 h-28 rounded-full object-cover border-4 border-surface-elevated shadow-md -mt-16 relative z-10 shrink-0 bg-champagne-cream"
            />
            <div className="flex flex-col gap-1.5">
              <span
                role="status"
                className={`self-start inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full font-label text-label-md font-medium ${
                  activeWorkshop.isOpen
                    ? 'bg-status-approved-bg text-status-approved'
                    : 'bg-status-pending-bg text-status-pending-text'
                }`}
              >
                <span aria-hidden="true">●</span>
                <span>
                  {activeWorkshop.isOpen
                    ? 'Đang mở cửa đón khách tham quan'
                    : activeWorkshop.statusText}
                </span>
              </span>
              <h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary text-balance">
                {activeWorkshop.name}
              </h1>
              <p className="font-body text-body-md text-on-surface-muted flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                <span>
                  {activeWorkshop.address} · {activeWorkshop.loomsCount} khung cửi truyền thống
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => setBookingOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium hover:opacity-90 transition-opacity shadow-[0_8px_20px_-6px_var(--color-shadow-accent-40)] whitespace-nowrap"
            >
              Đặt lịch thăm xưởng
            </button>
          </div>
        </div>
      </section>

      {/* 2-Column Body */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left Main */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-xl">
          <article className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg sm:p-gutter-xl shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)] flex flex-col gap-gutter-lg">
            <div>
              <span className="font-display italic text-body-md text-on-accent-container">
                {activeWorkshop.storyLead}
              </span>
              <h2 className="font-headline text-headline-lg font-semibold text-primary mt-1">
                Câu chuyện gia đình &amp; Lịch sử làm nghề
              </h2>
            </div>

            <div className="flex flex-col gap-gutter-md font-body text-body-lg text-on-surface max-w-prose text-pretty">
              {activeWorkshop.storyParagraphs.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-2">
              {activeWorkshop.gallery.map((item, idx) => (
                <figure key={idx} className="flex flex-col gap-1.5">
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-champagne-cream border border-soft-silk-sand">
                    <SilkImage
                      src={item.url}
                      fallbackSrc={item.fallback}
                      alt={item.caption}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="font-label text-label-md text-on-surface-muted">
                    {item.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </article>

          {/* Featured Products */}
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex items-end justify-between gap-gutter-md">
              <h2 className="font-headline text-headline-lg font-semibold text-primary">
                Sản phẩm tiêu biểu của xưởng
              </h2>
              <button
                type="button"
                onClick={() => navigate('/san-pham')}
                className="font-label text-label-lg font-medium text-primary hover:text-on-accent-container transition-colors whitespace-nowrap"
              >
                Xem tất cả →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg items-stretch">
              {displayedProducts.map((product) => (
                <article
                  key={product.id}
                  onClick={() => navigate({ path: '/san-pham/chi-tiet', productId: product.id })}
                  className="cursor-pointer group h-full bg-surface-elevated rounded-2xl border border-soft-silk-sand overflow-hidden flex flex-col shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)]"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-champagne-cream">
                    <SilkImage
                      src={product.thumbUrl || thumbnailForImage(product.image, product.fallbackImage)}
                      fallbackSrc={thumbnailForImage(product.fallbackImage)}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-gutter-md flex-1 flex flex-col justify-between gap-3">
                    <div className="flex flex-col gap-1.5">
                      <span
                        className={`self-start px-2.5 py-0.5 rounded-full font-label text-label-md font-medium ${badgeStyle(
                          product.badgeVariant
                        )}`}
                      >
                        {product.badgeText}
                      </span>
                      <h3 className="font-headline text-headline-sm font-semibold text-primary group-hover:text-on-accent-container transition-colors">
                        {product.name}
                      </h3>
                    </div>
                    <div className="pt-2.5 border-t border-soft-silk-sand flex items-baseline justify-between">
                      <span className="font-title text-title-md font-semibold text-primary tabular-nums">
                        {product.priceUnit}
                      </span>
                      <span className="font-label text-label-md font-medium text-on-surface-muted tabular-nums">
                        {product.moq}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-xl">
          {/* Quality Certificates */}
          <div className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)] flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-soft-silk-sand">
              <h2 className="font-headline text-headline-sm font-semibold text-primary">
                Chứng nhận chất lượng
              </h2>
              <BadgeCheck className="w-5 h-5 text-primary" aria-hidden="true" />
            </div>

            <div className="flex flex-col gap-3">
              {activeWorkshop.certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="p-3.5 rounded-xl bg-surface border border-soft-silk-sand flex flex-col gap-2"
                >
                  <span className="font-title text-title-md font-semibold text-primary">
                    {cert.title}
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-muted tabular-nums">
                    {cert.code}
                  </span>
                  {cert.status === 'verified' ? (
                    <span className="self-start inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-status-approved-bg text-status-approved font-label text-label-md font-medium">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Đã xác minh</span>
                    </span>
                  ) : (
                    <span className="self-start inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-label text-label-md font-medium">
                      <span aria-hidden="true">●</span>
                      <span>Đã cung cấp • Chờ xác minh</span>
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Mini Map */}
          <div className="bg-champagne-cream rounded-2xl border border-soft-silk-sand p-gutter-lg shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)] flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm font-semibold text-primary">
              Vị trí xưởng &amp; Giờ đón khách
            </h2>

            <button
              type="button"
              onClick={() => navigate({ path: '/ban-do', workshopId: activeWorkshop.id })}
              className="relative h-56 w-full rounded-xl overflow-hidden border border-soft-silk-sand bg-surface-elevated text-left group"
            >
              <svg
                viewBox="0 0 400 240"
                className="w-full h-full object-cover"
                role="img"
                aria-label={`Bản đồ vị trí ${activeWorkshop.name}`}
              >
                <rect width="400" height="240" fill="var(--color-map-paper)" />
                <path
                  d="M0 60 H400 M0 120 H400 M0 180 H400 M80 0 V240 M160 0 V240 M240 0 V240 M320 0 V240"
                  stroke="var(--color-soft-silk-sand)"
                  strokeWidth="1"
                />
                <path d="M30 50 L370 85" stroke="var(--color-map-road)" strokeWidth="10" strokeLinecap="round" />
                <path d="M140 20 L170 220" stroke="var(--color-map-road)" strokeWidth="8" strokeLinecap="round" />
                <text
                  x="195"
                  y="62"
                  fill="var(--color-on-surface-muted)"
                  fontSize="11"
                  fontFamily="var(--font-body)"
                  fontWeight="600"
                >
                  Phố Lụa Vạn Phúc
                </text>
              </svg>

              <div className="absolute top-[36%] left-[44%] -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 px-3 py-1 rounded-full bg-accent text-on-accent shadow-md font-label text-label-md font-medium whitespace-nowrap group-hover:scale-105 transition-transform">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{activeWorkshop.shortAddress.split(',')[0]}</span>
              </div>

              <div className="absolute bottom-2 right-2 px-2.5 py-0.5 rounded-full bg-surface-elevated/95 border border-soft-silk-sand font-mono text-mono-sm text-on-surface-muted">
                Mở bản đồ
              </div>
            </button>

            <div className="flex flex-col gap-2 font-body text-body-md">
              <div className="flex items-center justify-between gap-2">
                <span className="text-on-surface-muted">Giờ mở cửa hàng ngày</span>
                <span className="font-title text-title-md font-semibold text-primary tabular-nums text-right">
                  {activeWorkshop.hours}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-on-surface-muted">Điện thoại xưởng</span>
                <span className="font-mono text-mono-sm text-primary tabular-nums">
                  {activeWorkshop.phone}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </section>

      {/* Visit Booking Modal */}
      {bookingOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <div className="w-full max-w-lg bg-surface-elevated rounded-3xl border border-soft-silk-sand p-gutter-xl shadow-2xl flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-label text-label-md font-medium text-on-accent-container">
                  {activeWorkshop.shortName}
                </span>
                <h2 id="booking-modal-title" className="font-display text-headline-md font-semibold text-primary mt-0.5">
                  Đặt lịch thăm xưởng &amp; xem mẫu
                </h2>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setBookingOpen(false)}
                className="w-9 h-9 rounded-full bg-champagne-cream flex items-center justify-center text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBookVisit} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="visit-name" className="font-label text-label-lg font-medium text-on-surface">
                    Họ và tên
                  </label>
                  <input
                    id="visit-name"
                    type="text"
                    required
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="Trần Hải Yến"
                    className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="visit-phone" className="font-label text-label-lg font-medium text-on-surface">
                    Số điện thoại
                  </label>
                  <input
                    id="visit-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0912 345 678"
                    className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="visit-date" className="font-label text-label-lg font-medium text-on-surface">
                    Ngày dự kiến
                  </label>
                  <input
                    id="visit-date"
                    type="date"
                    required
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="visit-guests" className="font-label text-label-lg font-medium text-on-surface">
                    Số lượng khách
                  </label>
                  <input
                    id="visit-guests"
                    type="number"
                    min={1}
                    max={40}
                    required
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md tabular-nums"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="visit-note" className="font-label text-label-lg font-medium text-on-surface">
                  Mục đích tham quan (tùy chọn)
                </label>
                <textarea
                  id="visit-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Tham quan khung cửi, trải nghiệm dệt hoặc làm việc đơn hàng sỉ B2B..."
                  className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setBookingOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-soft-silk-sand bg-surface text-primary font-label text-label-md font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium hover:opacity-90"
                >
                  Xác nhận lịch hẹn
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};
