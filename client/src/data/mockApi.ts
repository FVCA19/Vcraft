/** Demo responses for the public catalog endpoints in docs/openapi.yaml.
 * Keep these DTOs at the API boundary; pages still use the richer display fixtures in mockData.ts.
 */
import { INITIAL_PRODUCTS, INITIAL_WORKSHOPS } from './mockData';
import type { ProductCategory } from '../types';
import { thumbnailForImage } from '../lib/images';

type Unit = 'MET' | 'CHIEC' | 'BO';
interface CategoryRef { id: number; slug: string; name: string }
interface WorkshopRef { id: number; slug: string; name: string; thumbUrl: string | null }
interface Meta { page: number; limit: number; total: number }
interface Page<T> { data: T[]; meta: Meta }

export interface CategoryDto extends CategoryRef { defaultUnit: Unit; sortOrder: number }
export interface WorkshopCardDto {
  slug: string; name: string; tagline: string | null; address: string;
  thumbUrl: string | null; isOpenForVisit: boolean; categories: CategoryRef[];
}
export interface ProductCardDto {
  id: number; slug: string; name: string; price: number; unit: Unit;
  isUnique: boolean; thumbUrl: string | null; workshop: WorkshopRef; category: CategoryRef;
}

const CATEGORY_DATA: Record<ProductCategory, CategoryDto> = {
  'khan-lua': { id: 1, slug: 'khan-lua', name: 'Khăn lụa', defaultUnit: 'CHIEC', sortOrder: 1 },
  'vai-lua-van': { id: 2, slug: 'vai-lua-van', name: 'Vải lụa Vân', defaultUnit: 'MET', sortOrder: 2 },
  'ao-dai-lua': { id: 3, slug: 'ao-dai-lua', name: 'Áo dài lụa', defaultUnit: 'BO', sortOrder: 3 },
  'ca-vat-lua': { id: 4, slug: 'ca-vat-lua', name: 'Cà vạt lụa', defaultUnit: 'CHIEC', sortOrder: 4 },
};

const workshopRefs = new Map(INITIAL_WORKSHOPS.map((ws, index) => [ws.id, {
  id: index + 1, slug: ws.id, name: ws.name, thumbUrl: ws.thumbUrl || thumbnailForImage(ws.avatar, ws.avatarFallback),
}] as const));

export const mockApi = {
  categories: (): { data: CategoryDto[] } => ({ data: Object.values(CATEGORY_DATA) }),
  workshops: (page = 1, limit = 20): Page<WorkshopCardDto> => {
    const data = INITIAL_WORKSHOPS.map((ws) => ({
      slug: ws.id, name: ws.name, tagline: ws.summary, address: ws.address,
      thumbUrl: ws.thumbUrl || thumbnailForImage(ws.avatar, ws.avatarFallback), isOpenForVisit: ws.isOpen,
      categories: [...new Map(INITIAL_PRODUCTS.filter((p) => p.workshopId === ws.id)
        .map((p) => [p.category, CATEGORY_DATA[p.category]])).values()],
    }));
    return { data: data.slice((page - 1) * limit, page * limit), meta: { page, limit, total: data.length } };
  },
  products: (page = 1, limit = 20): Page<ProductCardDto> => {
    const data = INITIAL_PRODUCTS.map((p, index) => ({
      id: index + 1, slug: p.id, name: p.name, price: p.price,
      unit: CATEGORY_DATA[p.category].defaultUnit, isUnique: false,
      thumbUrl: p.thumbUrl || thumbnailForImage(p.image, p.fallbackImage),
      workshop: workshopRefs.get(p.workshopId) || { id: 0, slug: p.workshopId, name: p.workshopName, thumbUrl: null },
      category: CATEGORY_DATA[p.category],
    }));
    return { data: data.slice((page - 1) * limit, page * limit), meta: { page, limit, total: data.length } };
  },
};
