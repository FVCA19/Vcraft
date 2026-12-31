import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SilkImage } from '../components/SilkImage';
import { publicApi, type MapPinDto } from '../lib/publicApi';

export const VillageMapPage: React.FC = () => {
  const { route, navigate } = useApp();
  const [pins, setPins] = useState<MapPinDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const [selectedId, setSelectedId] = useState(route.workshopId || '');
  const mapNode = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    let active = true;
    publicApi.map().then((rows) => { if (active) setPins(rows); }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Không tải được bản đồ.');
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!mapNode.current || mapRef.current) return;
    const map = L.map(mapNode.current).setView([20.979, 105.775], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    return () => { map.remove(); mapRef.current = null; layerRef.current = null; };
  }, []);

  const query = search.trim().toLocaleLowerCase('vi');
  const visible = pins.filter((pin) => (!openOnly || pin.isOpenForVisit) &&
    (!query || `${pin.name} ${pin.tagline || ''}`.toLocaleLowerCase('vi').includes(query)));
  const selected = visible.find((pin) => pin.slug === selectedId) || visible[0];

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    visible.forEach((pin) => {
      const marker = L.circleMarker([pin.lat, pin.lng], {
        radius: pin.slug === selected?.slug ? 12 : 9,
        color: '#fff', weight: 2, fillColor: pin.slug === selected?.slug ? '#b87535' : '#684b35', fillOpacity: 1,
      }).addTo(layer);
      marker.bindTooltip(pin.name, { direction: 'top' });
      marker.on('click', () => setSelectedId(pin.slug));
    });
    if (selected) map.panTo([selected.lat, selected.lng]);
  }, [pins, search, openOnly, selectedId]);

  return (
    <main className="flex-1 flex flex-col lg:flex-row min-h-[calc(100vh-4rem)]">
      <aside className="w-full lg:w-[390px] shrink-0 bg-surface border-r border-soft-silk-sand p-gutter-lg flex flex-col gap-4 z-10">
        <h1 className="font-headline text-headline-md font-semibold text-primary">Bản đồ Làng lụa Vạn Phúc</h1>
        <p className="font-body text-body-md text-on-surface-muted">{visible.length} xưởng trên bản đồ</p>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-muted" aria-hidden="true" />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm tên xưởng" className="w-full pl-11 pr-4 py-2.5 rounded-full border border-soft-silk-sand" />
        </div>
        <label className="font-label text-label-md text-primary flex items-center gap-2">
          <input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.target.checked)} />
          Chỉ hiện xưởng nhận khách tham quan
        </label>
        {error && <p role="alert" className="text-status-pending-text">{error}</p>}
        <div className="flex flex-col gap-2 overflow-y-auto max-h-[360px] lg:max-h-[65vh]">
          {visible.map((pin) => (
            <button key={pin.slug} type="button" onClick={() => setSelectedId(pin.slug)}
              className={`text-left p-3 rounded-2xl border flex gap-3 ${selected?.slug === pin.slug ? 'border-accent bg-champagne-cream' : 'border-soft-silk-sand'}`}>
              <SilkImage src={pin.thumbUrl || ''} alt={pin.name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
              <span className="min-w-0"><strong className="block text-primary">{pin.name}</strong>
                <span className="block text-on-surface-muted">{pin.tagline || ''}</span></span>
            </button>
          ))}
          {!error && pins.length > 0 && visible.length === 0 && <p>Không có xưởng phù hợp.</p>}
        </div>
        {selected && <div className="border-t border-soft-silk-sand pt-4">
          <h2 className="font-headline text-headline-sm font-semibold text-primary">{selected.name}</h2>
          <p className="text-on-surface-muted">{selected.visitHours || selected.tagline || ''}</p>
          <button type="button" onClick={() => navigate({ path: '/xuong-lua', workshopId: selected.slug })}
            className="mt-3 px-5 py-2 rounded-full bg-accent text-on-accent">Xem chi tiết xưởng →</button>
        </div>}
      </aside>
      <section className="relative flex-1 min-h-[500px]" aria-label="Bản đồ các xưởng lụa">
        <div ref={mapNode} className="absolute inset-0" />
      </section>
    </main>
  );
};
