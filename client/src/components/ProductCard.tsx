import type { Product } from '../types';
import { SilkImage } from './SilkImage';
import { thumbnailForImage } from '../lib/images';

const badgeStyles: Record<Product['badgeVariant'], string> = {
  accent: 'bg-accent-container text-on-accent-container',
  pending: 'bg-status-pending-bg text-status-pending-text',
  approved: 'bg-status-approved-bg text-status-approved',
  primary: 'bg-primary-container text-on-primary-container',
};

export function ProductCard({ product, onOpen, onWorkshopOpen, detail }: {
  product: Product; onOpen: () => void; onWorkshopOpen?: () => void; detail?: string;
}) {
  return <article className="group h-full bg-surface-elevated rounded-2xl border border-soft-silk-sand overflow-hidden flex flex-col shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)] hover:shadow-[0_18px_36px_-12px_var(--color-shadow-sand-16)] transition-shadow duration-200">
    <button type="button" onClick={onOpen} className="text-left flex flex-col flex-1 group">
      <div className="aspect-[4/3] overflow-hidden bg-champagne-cream w-full"><SilkImage src={product.thumbUrl || thumbnailForImage(product.image, product.fallbackImage)} fallbackSrc={thumbnailForImage(product.fallbackImage)} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" /></div>
      <div className="p-gutter-lg flex-1 flex flex-col justify-between gap-gutter-md w-full">
        <div className="flex flex-col gap-2"><span className={`self-start px-3 py-0.5 rounded-full font-label text-label-md font-medium ${badgeStyles[product.badgeVariant]}`}>{product.badgeText}</span>
          <h3 className="font-headline text-headline-sm font-semibold text-primary group-hover:text-on-accent-container transition-colors">{product.name}</h3>
          {!onWorkshopOpen && <p className="font-body text-body-md text-on-surface-muted">{product.workshopName}</p>}
        </div>
        <div className="pt-3 border-t border-soft-silk-sand flex items-baseline justify-between"><span className="font-title text-title-md font-semibold text-primary tabular-nums">{product.priceUnit}</span><span className="font-label text-label-md font-medium text-on-surface-muted tabular-nums">{detail || product.moq}</span></div>
      </div>
    </button>
    {onWorkshopOpen && <button type="button" onClick={onWorkshopOpen} className="text-left px-gutter-lg pb-gutter-md font-body text-body-md text-on-surface-muted hover:text-primary">{product.workshopName}</button>}
  </article>;
}
