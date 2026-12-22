import { Clock } from 'lucide-react';
import type { Workshop } from '../types';
import { SilkImage } from './SilkImage';
import { thumbnailForImage } from '../lib/images';

export function WorkshopCard({ workshop: ws, onOpen }: { workshop: Workshop; onOpen: () => void }) {
  return <button type="button" onClick={onOpen} className="text-left group h-full bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-md flex flex-col justify-between gap-gutter-md shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)] hover:shadow-[0_18px_36px_-12px_var(--color-shadow-sand-16)] transition-shadow duration-200">
    <div className="flex flex-col gap-gutter-md"><div className="aspect-[4/3] rounded-2xl overflow-hidden bg-champagne-cream"><SilkImage src={ws.thumbUrl || thumbnailForImage(ws.avatar, ws.avatarFallback)} fallbackSrc={thumbnailForImage(ws.avatarFallback)} alt={ws.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" /></div>
      <span className={`self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-md font-medium ${ws.isOpen ? 'bg-status-approved-bg text-status-approved' : 'bg-status-pending-bg text-status-pending-text'}`}>● {ws.isOpen ? 'Đang mở cửa đón khách' : ws.statusText}</span>
      <h3 className="font-headline text-headline-sm font-semibold text-primary group-hover:text-on-accent-container transition-colors">{ws.name}</h3>
      <p className="font-body text-body-md text-on-surface-muted text-pretty">{ws.summary}</p></div>
    <div className="pt-3 border-t border-soft-silk-sand flex items-center justify-between font-label text-label-md font-medium text-on-surface-muted w-full"><span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4" aria-hidden="true" />Giờ mở cửa</span><span className="text-primary tabular-nums">{ws.hours}</span></div>
  </button>;
}
