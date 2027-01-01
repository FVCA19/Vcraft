import { useEffect, useRef } from 'react';
import L from 'leaflet';

export function WorkshopLocationPicker({ lat, lng, onPick }: { lat: number; lng: number; onPick: (lat: number, lng: number) => void }) {
  const node = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.CircleMarker | null>(null);
  useEffect(() => {
    if (!node.current) return;
    const instance = L.map(node.current).setView([lat, lng], 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(instance);
    const pin = L.circleMarker([lat, lng], { radius: 10, color: '#fff', weight: 2, fillColor: '#b87535', fillOpacity: 1 }).addTo(instance);
    instance.on('click', (event: L.LeafletMouseEvent) => onPick(Number(event.latlng.lat.toFixed(6)), Number(event.latlng.lng.toFixed(6))));
    map.current = instance; marker.current = pin;
    return () => { instance.remove(); map.current = null; marker.current = null; };
  }, []);
  useEffect(() => { marker.current?.setLatLng([lat, lng]); }, [lat, lng]);
  return <div ref={node} className="h-64 w-full rounded-xl" role="application" aria-label="Chọn vị trí xưởng trên bản đồ" />;
}
