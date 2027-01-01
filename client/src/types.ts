export type UserRole = 'buyer' | 'artisan' | 'admin';

export interface AuthUser {
  role: UserRole;
  name: string;
  email: string;
  initials: string;
  label: string;
  workshopId?: string;
  mustChangePassword?: boolean;
  avatarUrl?: string | null;
}

export type RoutePath =
  | '/'
  | '/san-pham'
  | '/san-pham/chi-tiet'
  | '/xuong-lua'
  | '/ban-do'
  | '/tin-tuc'
  | '/tin-tuc/chi-tiet'
  | '/dang-ky'
  | '/dang-nhap'
  | '/doi-mat-khau'
  | '/ho-so'
  | '/khong-tim-thay'
  | '/truy-xuat'
  | '/buyer/bao-gia'
  | '/buyer/bao-gia/chi-tiet'
  | '/artisan'
  | '/admin'
  | '/thong-bao';

export interface RouteState {
  path: RoutePath;
  productId?: string;
  workshopId?: string;
  batchCode?: string;
  newsId?: string;
  quoteCode?: string;
}

export type ProductCategory = 'khan-lua' | 'vai-lua-van' | 'ao-dai-lua' | 'ca-vat-lua';

export interface ProductionBatch {
  code: string;
  productId: string;
  productName: string;
  workshopId: string;
  workshopName: string;
  date: string;
  quantityLabel: string;
  originFiber: string;
  loomNumber: string;
  dyeMethod: string;
  status: 'verified' | 'pending';
  steps: {
    date: string;
    title: string;
    location: string;
    artisan: string;
    note: string;
    images?: string[];
  }[];
}

export interface Product {
  id: string;
  name: string;
  badgeText: string;
  badgeVariant: 'primary' | 'accent' | 'approved' | 'pending';
  category: ProductCategory;
  workshopId: string;
  workshopName: string;
  price: number;
  priceUnit: string;
  moq: string;
  spec: string;
  material: string;
  color?: string;
  description: string;
  image: string;
  fallbackImage: string;
  thumbUrl?: string;
  gallery: { url: string; fallback: string; alt: string }[];
  featured?: boolean;
  batchCodes: string[];
}

export interface Certificate {
  id: string;
  title: string;
  code: string;
  status: 'verified' | 'pending';
}

export interface Workshop {
  id: string;
  name: string;
  shortName: string;
  artisanName: string;
  address: string;
  shortAddress: string;
  phone: string;
  hours: string;
  isOpen: boolean;
  statusText: string;
  loomsCount: number;
  specialty: string;
  summary: string;
  storyLead: string;
  storyParagraphs: string[];
  avatar: string;
  avatarFallback: string;
  thumbUrl?: string;
  coverImage: string;
  coverFallback: string;
  gallery: { url: string; fallback: string; caption: string }[];
  certificates: Certificate[];
  mapPosition: {
    previewTop: string;
    previewLeft: string;
    fullTop: string;
    fullLeft: string;
    popupTop: string;
    popupLeft: string;
  };
  verified: boolean;
}

export interface NewsArticle {
  id: string;
  category: 'festival' | 'exhibition';
  categoryLabel: string;
  badgeVariant: 'accent' | 'primary' | 'approved';
  date: string;
  title: string;
  excerpt: string;
  location: string;
  content: string[];
  image: string;
  fallbackImage: string;
  thumbUrl?: string;
  featured?: boolean;
  published: boolean;
}

export interface RfqRequest {
  id: string;
  productId: string;
  productName: string;
  workshopId: string;
  workshopName: string;
  buyerName: string;
  buyerEmail: string;
  quantity: string;
  targetDate: string;
  note: string;
  createdAt: string;
  status: 'pending' | 'quoted' | 'accepted';
  quotedPrice?: string;
  artisanReply?: string;
}

export interface VisitBooking {
  id: string;
  workshopId: string;
  workshopName: string;
  visitorName: string;
  phone: string;
  date: string;
  guests: number;
  note: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'rfq' | 'batch' | 'event' | 'system';
  roleTarget?: UserRole | 'all';
}
