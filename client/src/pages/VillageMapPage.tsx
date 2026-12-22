import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SilkImage } from '../components/SilkImage';
import { thumbnailForImage } from '../lib/images';

export const VillageMapPage: React.FC = () => {
  const { route, navigate, workshops } = useApp();
  const [selectedId, setSelectedId] = useState<string>(
    route.workshopId && workshops.some((w) => w.id === route.workshopId)
      ? route.workshopId
      : workshops[0].id
  );
  const [search, setSearch] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const [zoom, setZoom] = useState(1);

  const filteredWorkshops = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workshops.filter((w) => {
      const matchOpen = !openOnly || w.isOpen;
      const matchQuery =
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.artisanName.toLowerCase().includes(q) ||
        w.address.toLowerCase().includes(q) ||
        w.specialty.toLowerCase().includes(q);
      return matchOpen && matchQuery;
    });
  }, [workshops, search, openOnly]);

  const selectedWorkshop = filteredWorkshops.find((w) => w.id === selectedId) || filteredWorkshops[0];

  useEffect(() => {
    if (selectedWorkshop && selectedWorkshop.id !== selectedId) setSelectedId(selectedWorkshop.id);
  }, [selectedWorkshop, selectedId]);

  return (
    <main className="flex-1 flex flex-col lg:flex-row min-h-[calc(100vh-4rem)]">
      {/* Left Floating Sidebar */}
      <aside className="w-full lg:w-[390px] shrink-0 bg-surface border-b lg:border-b-0 lg:border-r border-soft-silk-sand shadow-[8px_0_30px_-10px_var(--color-shadow-sand-12)] z-10 flex flex-col">
        <div className="p-gutter-lg border-b border-soft-silk-sand flex flex-col gap-gutter-md">
          <div>
            <span className="font-display italic text-body-md text-on-accent-container">
              Phố Lụa Hà Đông · {filteredWorkshops.length} cơ sở
            </span>
            <h1 className="font-headline text-headline-md font-semibold text-primary mt-0.5">
              Bản đồ Làng lụa Vạn Phúc
            </h1>
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 text-on-surface-muted absolute left-4 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên xưởng, nghệ nhân, địa chỉ..."
              className="w-full pl-11 pr-4 py-2.5 rounded-full border border-soft-silk-sand bg-surface-elevated font-body text-body-md text-on-surface focus:border-primary"
            />
          </div>

          <label className="p-3 rounded-2xl bg-champagne-cream border border-soft-silk-sand flex items-center justify-between gap-3 cursor-pointer">
            <span className="font-label text-label-md font-medium text-primary">
              Chỉ hiển thị xưởng đang mở cửa
            </span>
            <span className="relative inline-flex items-center">
              <input
                type="checkbox"
                checked={openOnly}
                onChange={(e) => setOpenOnly(e.target.checked)}
                className="sr-only peer"
              />
              <span className="w-11 h-6 bg-soft-silk-sand rounded-full peer peer-checked:bg-accent transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-surface-elevated after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-5" />
            </span>
          </label>
        </div>

        <div className="p-gutter-lg flex-1 flex flex-col gap-3 overflow-y-auto max-h-[420px] lg:max-h-none">
          {filteredWorkshops.length === 0 ? (
            <div className="p-6 rounded-2xl bg-surface-elevated border border-soft-silk-sand text-center font-body text-body-md text-on-surface-muted">
              Không có xưởng nào khớp với bộ lọc hiện tại.
            </div>
          ) : (
            filteredWorkshops.map((w) => {
              const active = w.id === selectedWorkshop.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedId(w.id)}
                  className={`w-full text-left p-3 rounded-2xl bg-surface-elevated flex items-center gap-3 transition-all ${
                    active
                      ? 'border-2 border-accent shadow-[0_10px_30px_-10px_var(--color-shadow-sand-12)]'
                      : 'border border-soft-silk-sand hover:border-primary shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)]'
                  }`}
                >
                  <SilkImage
                    src={w.thumbUrl || thumbnailForImage(w.avatar, w.avatarFallback)}
                    fallbackSrc={thumbnailForImage(w.avatarFallback)}
                    alt={w.name}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <h2 className="font-headline text-headline-sm font-semibold text-primary truncate">
                      {w.shortName}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-muted truncate">
                      {w.shortAddress}
                    </p>
                    <span
                      className={`self-start inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-md font-medium ${
                        w.isOpen
                          ? 'bg-status-approved-bg text-status-approved'
                          : 'bg-status-pending-bg text-status-pending-text'
                      }`}
                    >
                      <span aria-hidden="true">●</span>
                      <span>{w.statusText}</span>
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Interactive Map Canvas */}
      <section
        className="flex-1 relative min-h-[600px] lg:min-h-[760px] bg-champagne-cream overflow-hidden"
        aria-label="Bản đồ tương tác Làng lụa Vạn Phúc"
      >
        <div
          className="absolute inset-0 transition-transform duration-200 origin-center"
          style={{ transform: `scale(${zoom})` }}
        >
          <svg
            viewBox="0 0 1050 860"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full object-cover"
            role="img"
            aria-label="Bản đồ khu vực Phố Lụa Vạn Phúc"
          >
            <rect width="1050" height="860" fill="var(--color-map-paper)" />
            <path
              d="M0 140 H1050 M0 280 H1050 M0 420 H1050 M0 560 H1050 M0 700 H1050 M175 0 V860 M350 0 V860 M525 0 V860 M700 0 V860 M875 0 V860"
              stroke="var(--color-soft-silk-sand)"
              strokeWidth="1"
            />
            <path
              d="M-30 760 Q 240 620, 520 670 T 1090 540"
              fill="none"
              stroke="var(--color-map-water)"
              strokeWidth="46"
              strokeLinecap="round"
            />
            <path d="M70 190 L980 265" stroke="var(--color-map-road)" strokeWidth="18" strokeLinecap="round" />
            <path d="M290 50 L370 810" stroke="var(--color-map-road)" strokeWidth="16" strokeLinecap="round" />
            <path d="M630 80 L590 780" stroke="var(--color-map-road)" strokeWidth="14" strokeLinecap="round" />
            <path d="M120 460 L920 510" stroke="var(--color-map-road)" strokeWidth="14" strokeLinecap="round" />
            <path d="M450 220 L480 480" stroke="var(--color-map-road)" strokeWidth="10" strokeLinecap="round" />
            <text
              x="410"
              y="210"
              fill="var(--color-on-surface-muted)"
              fontSize="14"
              fontFamily="var(--font-body)"
              fontWeight="600"
            >
              Phố Lụa Vạn Phúc
            </text>
            <text
              x="740"
              y="610"
              fill="var(--color-primary)"
              fontSize="13"
              fontFamily="var(--font-body)"
              fontWeight="500"
            >
              Sông Nhuệ
            </text>
            <text
              x="150"
              y="446"
              fill="var(--color-on-surface-muted)"
              fontSize="12"
              fontFamily="var(--font-body)"
            >
              Đường Vạn Phúc
            </text>
            <text
              x="645"
              y="135"
              fill="var(--color-outline)"
              fontSize="12"
              fontFamily="var(--font-body)"
            >
              Cổng Làng Vạn Phúc
            </text>
          </svg>

          {/* Pins */}
          {filteredWorkshops.map((w) => {
            const isActive = w.id === selectedWorkshop?.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setSelectedId(w.id)}
                style={{ top: w.mapPosition.fullTop, left: w.mapPosition.fullLeft }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 px-3.5 py-2 rounded-full shadow-lg border-2 border-surface-elevated font-label text-label-md font-medium whitespace-nowrap transition-transform hover:scale-105 z-10 ${
                  isActive ? 'bg-accent text-on-accent scale-105' : 'bg-primary text-on-primary'
                }`}
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>{w.shortName}</span>
              </button>
            );
          })}
        </div>

        {/* Floating Popup Card */}
        {selectedWorkshop && <div
          className="hidden sm:block absolute w-[320px] bg-surface-elevated rounded-2xl border border-soft-silk-sand shadow-[0_18px_40px_-12px_var(--color-shadow-primary-22)] overflow-hidden z-20 transition-all duration-300 -translate-x-1/2"
          style={{
            top: selectedWorkshop.mapPosition.popupTop,
            left: selectedWorkshop.mapPosition.popupLeft,
          }}
        >
          <div className="relative h-36 bg-champagne-cream">
            <SilkImage
              src={selectedWorkshop.thumbUrl || thumbnailForImage(selectedWorkshop.avatar, selectedWorkshop.avatarFallback)}
              fallbackSrc={thumbnailForImage(selectedWorkshop.avatarFallback)}
              alt={selectedWorkshop.name}
              className="w-full h-full object-cover"
            />
            <span
              className={`absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-md font-medium shadow-sm ${
                selectedWorkshop.isOpen
                  ? 'bg-status-approved-bg text-status-approved'
                  : 'bg-status-pending-bg text-status-pending-text'
              }`}
            >
              <span aria-hidden="true">●</span>
              <span>{selectedWorkshop.statusText}</span>
            </span>
          </div>
          <div className="p-gutter-md flex flex-col gap-2">
            <h2 className="font-headline text-headline-sm font-semibold text-primary">
              {selectedWorkshop.name}
            </h2>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              {selectedWorkshop.summary}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate({ path: '/xuong-lua', workshopId: selectedWorkshop.id })}
                className="w-full inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium hover:opacity-90 transition-opacity"
              >
                Xem chi tiết xưởng →
              </button>
            </div>
          </div>
        </div>}

        {/* Mobile Popup Card pinned bottom */}
        {selectedWorkshop && <div className="sm:hidden absolute bottom-4 left-4 right-4 bg-surface-elevated rounded-2xl border border-soft-silk-sand shadow-xl p-4 z-20 flex items-center gap-3">
          <SilkImage
            src={selectedWorkshop.thumbUrl || thumbnailForImage(selectedWorkshop.avatar, selectedWorkshop.avatarFallback)}
            fallbackSrc={thumbnailForImage(selectedWorkshop.avatarFallback)}
            alt={selectedWorkshop.name}
            className="w-16 h-16 rounded-xl object-cover shrink-0"
          />
          <div className="flex-1 min-w-0">
            <h2 className="font-headline text-title-md font-semibold text-primary truncate">
              {selectedWorkshop.name}
            </h2>
            <p className="font-body text-body-md text-on-surface-muted truncate">
              {selectedWorkshop.shortAddress}
            </p>
            <button
              type="button"
              onClick={() => navigate({ path: '/xuong-lua', workshopId: selectedWorkshop.id })}
              className="mt-1 font-label text-label-md font-medium text-on-accent-container hover:underline"
            >
              Xem chi tiết xưởng →
            </button>
          </div>
        </div>}

        {/* Zoom Controls */}
        <div className="absolute top-5 right-5 flex flex-col bg-surface-elevated rounded-xl border border-soft-silk-sand shadow-md overflow-hidden z-10">
          <button
            type="button"
            aria-label="Phóng to bản đồ"
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
            className="w-10 h-10 flex items-center justify-center text-primary hover:bg-champagne-cream border-b border-soft-silk-sand font-title text-title-md font-semibold"
          >
            +
          </button>
          <button
            type="button"
            aria-label="Thu nhỏ bản đồ"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
            className="w-10 h-10 flex items-center justify-center text-primary hover:bg-champagne-cream font-title text-title-md font-semibold"
          >
            −
          </button>
        </div>

        <div className="hidden sm:block absolute bottom-4 right-4 px-3.5 py-1.5 rounded-full bg-surface-elevated/95 border border-soft-silk-sand font-mono text-mono-sm text-on-surface-muted shadow-sm z-10">
          Bản đồ tương tác · Làng lụa Vạn Phúc
        </div>
      </section>
    </main>
  );
};
