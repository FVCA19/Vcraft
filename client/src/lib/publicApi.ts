import { apiAllPages, apiPage, apiRequest } from './api';
import type { Product, ProductionBatch, Workshop } from '../types';

interface ImageDto { thumbUrl?: string; mediumUrl?: string; largeUrl?: string }
interface Ref { slug: string; name: string }
interface ProductDto {
  slug: string; name: string; price: number; unit: string; isUnique: boolean;
  thumbUrl: string | null; workshop: Ref; category: Ref;
  description?: string; material?: string; pattern?: string; color?: string;
  images?: ImageDto[]; batch?: { code: string } | null;
}
interface WorkshopDto {
  slug: string; name: string; tagline?: string | null; address: string;
  isOpenForVisit: boolean; thumbUrl?: string | null; phone?: string | null;
  visitHours?: string | null; story?: string | null; coverImage?: ImageDto | null;
  images?: { image: ImageDto; caption?: string | null }[];
  certificates?: { id: number; name: string; issuer?: string | null }[];
  lat?: number; lng?: number;
}
export interface MapPinDto {
  slug: string; name: string; tagline: string | null; lat: number; lng: number;
  isOpenForVisit: boolean; visitHours: string | null; thumbUrl: string | null;
}
interface BatchDto {
  code: string; name: string; status: string; startedOn: string; completedOn: string | null;
  lengthM: number | null; material?: string | null; story?: string | null;
  workshop: Ref; milestones: { title: string; description?: string | null; happenedOn: string; images: ImageDto[] }[];
  products: { slug: string; name: string }[];
}
export interface CategoryDto { id: number; slug: string; name: string; defaultUnit: string }
export interface FacetsDto { colors: string[]; materials: string[]; patterns: string[]; priceRange: { min: number; max: number } }

const fallback = '';
export function toProduct(dto: ProductDto): Product {
  const image = dto.images?.[0]?.largeUrl || dto.images?.[0]?.mediumUrl || dto.thumbUrl || fallback;
  return {
    id: dto.slug, name: dto.name, badgeText: dto.isUnique ? 'Độc bản' : dto.category.name,
    badgeVariant: dto.isUnique ? 'accent' : 'primary', category: dto.category.slug as Product['category'],
    workshopId: dto.workshop.slug, workshopName: dto.workshop.name,
    price: Number(dto.price), priceUnit: dto.unit, moq: '', spec: dto.material || dto.pattern || '',
    material: dto.material || '', color: dto.color || '', description: dto.description || '', image, fallbackImage: fallback,
    thumbUrl: dto.thumbUrl || undefined,
    gallery: dto.images?.length ? dto.images.map((item) => ({ url: item.largeUrl || item.mediumUrl || item.thumbUrl || image, fallback, alt: dto.name })) : [{ url: image, fallback, alt: dto.name }],
    batchCodes: dto.batch ? [dto.batch.code] : [],
  };
}
export function toWorkshop(dto: WorkshopDto): Workshop {
  const image = dto.coverImage?.largeUrl || dto.coverImage?.mediumUrl || dto.thumbUrl || fallback;
  return {
    id: dto.slug, name: dto.name, shortName: dto.name, artisanName: '', address: dto.address,
    shortAddress: dto.address, phone: dto.phone || '', hours: dto.visitHours || '',
    isOpen: dto.isOpenForVisit, statusText: dto.isOpenForVisit ? 'Có nhận khách tham quan' : 'Chưa nhận khách tham quan',
    loomsCount: 0, specialty: dto.tagline || '', summary: dto.tagline || '', storyLead: dto.tagline || '',
    storyParagraphs: dto.story ? [dto.story] : [], avatar: image, avatarFallback: fallback,
    thumbUrl: dto.thumbUrl || undefined, coverImage: image, coverFallback: fallback,
    gallery: dto.images?.map(({ image: item, caption }) => ({ url: item.largeUrl || item.mediumUrl || item.thumbUrl || '', fallback, caption: caption || '' })) || [],
    certificates: dto.certificates?.map((cert) => ({ id: String(cert.id), title: cert.name, code: cert.issuer || '', status: 'verified' })) || [],
    mapPosition: { previewTop: '50%', previewLeft: '50%', fullTop: '50%', fullLeft: '50%', popupTop: '20%', popupLeft: '50%' },
    verified: true,
  };
}
export function toBatch(dto: BatchDto): ProductionBatch {
  const product = dto.products[0];
  return {
    code: dto.code, productId: product?.slug || '', productName: product?.name || dto.name,
    workshopId: dto.workshop.slug, workshopName: dto.workshop.name,
    date: dto.completedOn || dto.startedOn, quantityLabel: dto.lengthM ? `${dto.lengthM} m` : '',
    originFiber: dto.material || '', loomNumber: '', dyeMethod: '',
    status: dto.status === 'COMPLETED' ? 'verified' : 'pending',
    steps: dto.milestones.map((step) => ({ date: step.happenedOn, title: step.title, location: dto.workshop.name, artisan: dto.workshop.name, note: step.description || '', images: step.images.map((image) => image.mediumUrl || image.thumbUrl || '').filter(Boolean) })),
  };
}
export const publicApi = {
  categories: () => apiRequest<CategoryDto[]>('/api/categories'),
  facets: () => apiRequest<FacetsDto>('/api/products/facets'),
  products: (filters?: { color?: string; material?: string }) => {
    const params = new URLSearchParams();
    if (filters?.color) params.set('color', filters.color);
    if (filters?.material) params.set('material', filters.material);
    return apiAllPages<ProductDto>(`/api/products${params.size ? `?${params}` : ''}`).then((rows) => rows.map(toProduct));
  },
  productPage: async (page: number, filters: { q?: string; category?: string; workshop?: string; color?: string; material?: string; minPrice?: number; maxPrice?: number; sort?: string }) => {
    const params = new URLSearchParams({ page: String(page), limit: '6' });
    Object.entries(filters).forEach(([key, value]) => { if (value !== undefined && value !== '') params.set(key, String(value)); });
    const result = await apiPage<ProductDto>(`/api/products?${params}`);
    return { items: result.data.map(toProduct), hasMore: result.meta.page * result.meta.limit < result.meta.total, total: result.meta.total };
  },
  product: (slug: string) => apiRequest<ProductDto>(`/api/products/${encodeURIComponent(slug)}`).then(toProduct),
  workshops: (filters?: { q?: string; category?: string; openForVisit?: boolean }) => {
    const params = new URLSearchParams();
    if (filters?.q) params.set('q', filters.q);
    if (filters?.category) params.set('category', filters.category);
    if (filters?.openForVisit) params.set('openForVisit', 'true');
    return apiAllPages<WorkshopDto>(`/api/workshops${params.size ? `?${params}` : ''}`).then((rows) => rows.map(toWorkshop));
  },
  workshop: (slug: string) => apiRequest<WorkshopDto>(`/api/workshops/${encodeURIComponent(slug)}`).then(toWorkshop),
  map: () => apiRequest<MapPinDto[]>('/api/workshops/map'),
  batch: (code: string) => apiRequest<BatchDto>(`/api/batches/${encodeURIComponent(code)}`).then(toBatch),
};
