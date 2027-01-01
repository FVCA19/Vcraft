import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { publicApi, type MapPinDto } from '../lib/publicApi';

export function HomeMapPreview({ selectedSlug, onSelect }: { selectedSlug: string; onSelect: (slug: string) => void }) {
  const node = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const [pins, setPins] = useState<MapPinDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    publicApi.map().then((rows) => { if (active) setPins(rows); }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Không tải được bản đồ.');
    });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!node.current) return;
    const instance = L.map(node.current, { scrollWheelZoom: false }).setView([20.979, 105.775], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(instance);
    map.current = instance; layer.current = L.layerGroup().addTo(instance);
    return () => { instance.remove(); map.current = null; layer.current = null; };
  }, []);
  useEffect(() => {
    if (!map.current || !layer.current) return;
    layer.current.clearLayers();
    pins.forEach((pin) => {
      const marker = L.circleMarker([pin.lat, pin.lng], { radius: pin.slug === selectedSlug ? 10 : 7, color: '#fff', weight: 2, fillColor: pin.slug === selectedSlug ? '#b87535' : '#684b35', fillOpacity: 1 }).addTo(layer.current!);
      marker.bindTooltip(pin.name);
      marker.on('click', () => onSelect(pin.slug));
    });
    const chosen = pins.find((pin) => pin.slug === selectedSlug);
    if (chosen) map.current.panTo([chosen.lat, chosen.lng]);
  }, [pins, selectedSlug]);
  return <div className="lg:col-span-7 relative min-h-[380px] rounded-2xl overflow-hidden border border-soft-silk-sand bg-map-paper">
    <div ref={node} className="absolute inset-0" aria-label="Bản đồ các xưởng lụa" />
    {error && <p role="alert" className="absolute top-3 left-3 z-10 rounded-lg bg-surface-elevated p-2 text-status-rejected">{error}</p>}
  </div>;
}
