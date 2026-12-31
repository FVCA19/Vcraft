import React, { useState } from 'react';
import { MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LOCAL_IMAGES } from '../data/mockData';
import { SilkImage } from '../components/SilkImage';
import { thumbnailForImage } from '../lib/images';
import { ProductCard } from '../components/ProductCard';
import { WorkshopCard } from '../components/WorkshopCard';

export const HomePage: React.FC = () => {
  const { navigate, products, workshops, news } = useApp();
  const [activePinId, setActivePinId] = useState<string>('trieu-van-mao');
  const [mapZoom, setMapZoom] = useState<number>(1);

  const featuredProducts = products.slice(0, 4);
  const featuredWorkshops = workshops.slice(0, 3);
  const previewPins = workshops.slice(0, 3);
  const selectedWorkshop =
    previewPins.find((w) => w.id === activePinId) || previewPins[0];
  const visibleNews = news.filter((n) => n.published).slice(0, 3);

  return (
    <div className="flex-1">
      {/* 1. Flowing Silk Hero Section */}
      <section className="relative w-full bg-primary text-on-primary overflow-hidden">
        <div className="absolute inset-y-0 right-0 w-full lg:w-[62%]">
          <SilkImage
            src={LOCAL_IMAGES.heroLoom}
            fallbackSrc={LOCAL_IMAGES.artisanPortrait}
            alt="Nghệ nhân làng lụa Vạn Phúc dệt lụa tơ tằm trên khung cửi gỗ truyền thống"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/70 to-transparent" />
        </div>

        {/* Flowing Draped Deep-Indigo & Champagne-Gold Silk Waves */}
        <svg
          viewBox="0 0 1440 540"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="indigoSilk" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.98" />
              <stop offset="65%" stopColor="var(--color-indigo-gradient-mid)" stopOpacity="0.92" />
              <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.75" />
            </linearGradient>
            <linearGradient id="champagneSilk" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--color-champagne-cream)" stopOpacity="0.95" />
              <stop offset="50%" stopColor="var(--color-champagne-gradient-mid)" stopOpacity="0.88" />
              <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <path
            d="M720,0 C820,140 740,310 960,540 L0,540 L0,0 Z"
            fill="url(#champagneSilk)"
            opacity="0.88"
          />
          <path
            d="M620,0 C740,170 630,360 890,540 L0,540 L0,0 Z"
            fill="url(#indigoSilk)"
          />
          <path
            d="M560,0 C680,180 580,370 830,540"
            fill="none"
            stroke="var(--color-champagne-cream)"
            strokeWidth="2"
            opacity="0.22"
          />
        </svg>

        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-gutter-xl pt-20 pb-28 lg:pt-24 lg:pb-32 grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-elevated/15 border border-on-primary/25 font-label text-label-md font-medium text-on-primary">
              <span className="text-accent" aria-hidden="true">✦</span>
              <span>Triển lãm số &amp; Nền tảng Bán buôn</span>
            </span>

            <h1 className="font-display text-4xl sm:text-display-lg font-bold text-on-primary text-balance">
              Tinh hoa làng lụa Vạn Phúc,{' '}
              <em className="italic font-normal">muôn phương lan tỏa</em>
            </h1>

            <p className="font-body text-body-lg text-on-primary/90 max-w-prose text-pretty">
              Khám phá không gian triển lãm số của làng nghề dệt lụa ngàn năm tuổi và kết nối thu mua sỉ trực tiếp đến xưởng nghệ nhân Vạn Phúc với chứng nhận nguồn gốc minh bạch.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <button
                type="button"
                onClick={() => navigate('/san-pham')}
                className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium hover:opacity-90 transition-opacity duration-200 shadow-[0_10px_24px_-6px_var(--color-shadow-accent-45)] whitespace-nowrap"
              >
                Khám phá sản phẩm →
              </button>
              <button
                type="button"
                onClick={() => navigate('/ban-do')}
                className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-surface-elevated/15 border border-on-primary/35 text-on-primary font-label text-label-lg font-medium hover:bg-surface-elevated/25 transition-colors duration-200 whitespace-nowrap"
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>Xem bản đồ làng nghề</span>
              </button>
            </div>
          </div>
        </div>

        {/* Soft Curved Silk Wave Bottom Edge */}
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="relative z-10 block w-full h-14 lg:h-16 -mb-px"
          aria-hidden="true"
        >
          <path
            d="M0,28 C380,82 760,-6 1120,42 C1280,62 1380,44 1440,28 L1440,80 L0,80 Z"
            fill="var(--color-raw-silk-ivory)"
          />
        </svg>
      </section>

      {/* 2. Sản phẩm Lụa Tiêu biểu */}
      <section className="relative max-w-[1440px] mx-auto px-4 sm:px-gutter-xl pt-gutter-xl pb-section flex flex-col gap-gutter-xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-lg font-semibold text-primary">
              Sản phẩm Lụa Tiêu biểu
            </h2>
            <p className="font-body text-body-md text-on-surface-muted mt-1">
              Tuyển chọn những sản phẩm lụa tơ tằm thủ công chất lượng cao từ các xưởng nghề Vạn Phúc.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/san-pham')}
            className="font-label text-label-lg font-medium text-primary hover:text-on-accent-container inline-flex items-center gap-1.5 transition-colors shrink-0 self-start sm:self-auto"
          >
            Xem toàn bộ danh mục →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} onOpen={() => navigate({ path: '/san-pham/chi-tiet', productId: product.id })} />
          ))}
        </div>
      </section>

      {/* Organic Wave Into Champagne Cream */}
      <svg
        viewBox="0 0 1440 56"
        preserveAspectRatio="none"
        className="block w-full h-10 bg-surface -mb-px"
        aria-hidden="true"
      >
        <path
          d="M0,20 C420,58 980,0 1440,32 L1440,56 L0,56 Z"
          fill="var(--color-champagne-cream)"
        />
      </svg>

      {/* 3. Nghệ nhân & Xưởng dệt Tiêu biểu */}
      <section className="w-full bg-champagne-cream pb-section pt-gutter-lg">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-gutter-xl flex flex-col gap-gutter-xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-lg font-semibold text-primary">
                Nghệ nhân &amp; Xưởng dệt Tiêu biểu
              </h2>
              <p className="font-body text-body-md text-on-surface-muted mt-1">
                Những hộ gia đình nghệ nhân giữ lửa nghề truyền thống qua nhiều thế hệ tại Vạn Phúc.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/xuong-lua')}
              className="font-label text-label-lg font-medium text-primary hover:text-on-accent-container inline-flex items-center gap-1.5 transition-colors shrink-0 self-start sm:self-auto"
            >
              Xem danh sách xưởng thành viên →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {featuredWorkshops.map((ws) => (
              <WorkshopCard key={ws.id} workshop={ws} onOpen={() => navigate({ path: '/xuong-lua', workshopId: ws.id })} />
            ))}
          </div>
        </div>
      </section>

      {/* Wave Back to Ivory */}
      <svg
        viewBox="0 0 1440 56"
        preserveAspectRatio="none"
        className="block w-full h-10 bg-surface -mt-px"
        aria-hidden="true"
      >
        <path
          d="M0,36 C460,0 980,58 1440,18 L1440,0 L0,0 Z"
          fill="var(--color-champagne-cream)"
        />
      </svg>

      {/* 4. Bản đồ số Làng nghề Preview */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-gutter-xl py-section">
        <div className="relative bg-champagne-cream rounded-3xl border border-soft-silk-sand p-gutter-lg lg:p-gutter-xl shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          {/* Left: Stylized Sepia Map */}
          <div className="lg:col-span-7 relative min-h-[380px] rounded-2xl overflow-hidden border border-soft-silk-sand bg-map-paper">
            <div
              className="w-full h-full min-h-[380px] relative transition-transform duration-200 origin-center"
              style={{ transform: `scale(${mapZoom})` }}
            >
              <svg
                viewBox="0 0 800 480"
                className="w-full h-full object-cover min-h-[380px]"
                role="img"
                aria-label="Bản đồ số Làng lụa Vạn Phúc"
              >
                <rect width="800" height="480" fill="var(--color-map-paper)" />
                <path
                  d="M0 120 H800 M0 240 H800 M0 360 H800 M160 0 V480 M320 0 V480 M480 0 V480 M640 0 V480"
                  stroke="var(--color-soft-silk-sand)"
                  strokeWidth="1"
                />
                <path
                  d="M-20 420 Q 180 340, 380 370 T 820 290"
                  fill="none"
                  stroke="var(--color-map-water)"
                  strokeWidth="28"
                  strokeLinecap="round"
                />
                <path d="M80 95 L720 145" stroke="var(--color-map-road)" strokeWidth="14" strokeLinecap="round" />
                <path d="M220 40 L290 430" stroke="var(--color-map-road)" strokeWidth="12" strokeLinecap="round" />
                <path d="M460 70 L430 410" stroke="var(--color-map-road)" strokeWidth="10" strokeLinecap="round" />
                <path d="M130 230 L680 260" stroke="var(--color-map-road)" strokeWidth="10" strokeLinecap="round" />
                <text
                  x="330"
                  y="114"
                  fill="var(--color-on-surface-muted)"
                  fontSize="13"
                  fontFamily="var(--font-body)"
                  fontWeight="600"
                >
                  Phố Lụa Vạn Phúc
                </text>
                <text
                  x="535"
                  y="346"
                  fill="var(--color-primary)"
                  fontSize="12"
                  fontFamily="var(--font-body)"
                >
                  Sông Nhuệ
                </text>
              </svg>

              {previewPins.map((pin) => {
                const isActive = pin.id === selectedWorkshop?.id;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => setActivePinId(pin.id)}
                    style={{ top: pin.mapPosition.previewTop, left: pin.mapPosition.previewLeft }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full shadow-md font-label text-label-md font-medium whitespace-nowrap transition-all hover:scale-105 ${
                      isActive ? 'bg-accent text-on-accent z-10' : 'bg-primary text-on-primary'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{pin.shortName}</span>
                  </button>
                );
              })}
            </div>

            <div className="absolute top-4 left-4 flex flex-col bg-surface-elevated rounded-xl border border-soft-silk-sand shadow-sm overflow-hidden z-10">
              <button
                type="button"
                aria-label="Phóng to bản đồ"
                onClick={() => setMapZoom((z) => Math.min(1.4, Number((z + 0.15).toFixed(2))))}
                className="w-8 h-8 flex items-center justify-center text-primary hover:bg-champagne-cream border-b border-soft-silk-sand font-title text-title-md font-semibold"
              >
                +
              </button>
              <button
                type="button"
                aria-label="Thu nhỏ bản đồ"
                onClick={() => setMapZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                className="w-8 h-8 flex items-center justify-center text-primary hover:bg-champagne-cream font-title text-title-md font-semibold"
              >
                −
              </button>
            </div>

            <div className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-surface-elevated/95 border border-soft-silk-sand font-mono text-mono-sm text-on-surface-muted z-10">
              Bản đồ Vạn Phúc
            </div>
          </div>

          {/* Right: Workshop Highlight Card */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <span className="self-start px-3.5 py-1 rounded-full bg-surface-elevated border border-soft-silk-sand text-primary font-label text-label-md font-medium">
                Bản đồ số Làng nghề
              </span>
              <h2 className="font-headline text-headline-lg font-semibold text-primary text-balance">
                Khám phá {workshops.length} Xưởng Dệt trên Phố Lụa
              </h2>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                Tra cứu nhanh vị trí khung cửi, giờ mở cửa đón khách tham quan và đặt lịch làm việc trực tiếp với chủ xưởng.
              </p>
            </div>

            {selectedWorkshop && <div className="p-gutter-lg rounded-2xl bg-surface-elevated border border-soft-silk-sand flex flex-col gap-2 shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)]">
              <div className="flex items-start justify-between gap-2">
                <span className="font-headline text-headline-sm font-semibold text-primary">
                  {selectedWorkshop.name}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-md font-medium shrink-0 ${
                    selectedWorkshop.isOpen
                      ? 'bg-status-approved-bg text-status-approved'
                      : 'bg-status-pending-bg text-status-pending-text'
                  }`}
                >
                  {selectedWorkshop.statusText}
                </span>
              </div>
              <p className="font-body text-body-md text-on-surface-muted">
                {selectedWorkshop.shortAddress}, Hà Đông · {selectedWorkshop.loomsCount} khung cửi
              </p>
              <p className="font-label text-label-md font-medium text-primary">
                Thế mạnh: {selectedWorkshop.specialty}
              </p>
              <button
                type="button"
                onClick={() => navigate({ path: '/xuong-lua', workshopId: selectedWorkshop.id })}
                className="self-start mt-1 font-label text-label-md font-medium text-on-accent-container hover:underline"
              >
                Xem hồ sơ xưởng này →
              </button>
            </div>}

            <div>
              <button
                type="button"
                onClick={() => navigate('/ban-do')}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium hover:opacity-90 transition-opacity duration-200 shadow-[0_10px_24px_-6px_var(--color-shadow-accent-38)] whitespace-nowrap"
              >
                Mở bản đồ toàn màn hình →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Tin tức & Sự kiện làng nghề */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-gutter-xl pb-section flex flex-col gap-gutter-xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-lg font-semibold text-primary">
              Tin tức &amp; Sự kiện làng nghề
            </h2>
            <p className="font-body text-body-md text-on-surface-muted mt-1">
              Cập nhật lễ hội văn hóa, triển lãm áo dài và chương trình thương mại làng nghề Vạn Phúc.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/tin-tuc')}
            className="font-label text-label-lg font-medium text-primary hover:text-on-accent-container inline-flex items-center gap-1.5 transition-colors shrink-0 self-start sm:self-auto"
          >
            Xem tất cả tin tức →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {visibleNews.map((article) => (
            <article
              key={article.id}
              onClick={() => navigate({ path: '/tin-tuc/chi-tiet', newsId: article.id })}
              className="cursor-pointer group h-full bg-surface-elevated rounded-2xl border border-soft-silk-sand overflow-hidden flex flex-col shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)] hover:shadow-[0_18px_36px_-12px_var(--color-shadow-sand-16)] transition-shadow duration-200"
            >
              <div className="aspect-[4/3] overflow-hidden bg-champagne-cream">
                <SilkImage
                  src={article.thumbUrl || thumbnailForImage(article.image, article.fallbackImage)}
                  fallbackSrc={thumbnailForImage(article.fallbackImage)}
                  alt={article.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-gutter-lg flex-1 flex flex-col justify-between gap-gutter-md">
                <div className="flex flex-col gap-2">
                  <span
                    className={`self-start px-3 py-0.5 rounded-full font-label text-label-md font-medium tabular-nums ${
                      article.badgeVariant === 'accent'
                        ? 'bg-accent-container text-on-accent-container'
                        : article.badgeVariant === 'approved'
                        ? 'bg-status-approved-bg text-status-approved'
                        : 'bg-primary-container text-on-primary-container'
                    }`}
                  >
                    {article.categoryLabel} · {article.date}
                  </span>
                  <h3 className="font-headline text-headline-sm font-semibold text-primary group-hover:text-on-accent-container transition-colors">
                    {article.title}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-muted text-pretty">
                    {article.excerpt}
                  </p>
                </div>
                <span className="font-label text-label-lg font-medium text-primary group-hover:text-on-accent-container inline-flex items-center gap-1">
                  Xem chi tiết →
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
