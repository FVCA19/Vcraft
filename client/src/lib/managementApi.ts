import { apiAllPages, apiRequest } from './api';
import type { CategoryDto } from './publicApi';
import type { NewsDetailDto } from './newsApi';
import type { QuoteDetail, QuoteSummary } from './quotesApi';

export interface ImageUpload { id: number; thumbUrl: string; mediumUrl: string; largeUrl: string }
export interface AdminUser { id: number; email: string; fullName: string; phone: string | null; role: 'BUYER' | 'ARTISAN' | 'ADMIN'; status: 'ACTIVE' | 'LOCKED' }
export interface AdminStats { workshops: number; products: number; usersByRole: Record<string, number>; quotesByStatus: Record<string, number> }
export interface OwnWorkshop {
  id: number; slug: string; name: string; tagline: string | null; story: string | null; address: string;
  phone: string | null; lat: number; lng: number; isOpenForVisit: boolean; visitHours: string | null;
  categories: CategoryDto[]; images: { image: ImageUpload; caption: string | null }[];
  certificates: { id: number; name: string; issuer: string | null }[];
}
export interface OwnProduct {
  id: number; slug: string; name: string; status: 'DRAFT' | 'PUBLISHED' | 'HIDDEN'; price: number;
  categoryId: number; batchId: number | null; description: string | null; material: string | null;
  pattern: string | null; color: string | null; unit: 'MET' | 'CHIEC' | 'BO'; stockQty: number;
  isUnique: boolean; imageIds: number[]; coverImageId: number | null; images: ImageUpload[];
}
export interface OwnBatch {
  id: number; code: string; name: string; status: 'IN_PROGRESS' | 'COMPLETED'; startedOn: string;
  completedOn: string | null; material: string | null; pattern: string | null; story: string | null;
  lengthM: number | null; milestones: { id: number; stage: string; title: string; description: string | null; happenedOn: string; images: ImageUpload[] }[];
}
export interface Stage { stage: string; defaultTitle: string }
export interface ArtisanQuote extends QuoteSummary { matchesMyCategories?: boolean; myBid?: { status: string; unitPrice: number } | null }

const json = (value: unknown) => JSON.stringify(value);
export const uploadImages = (files: File[]) => {
  const body = new FormData();
  files.forEach((file) => body.append('files', file));
  return apiRequest<ImageUpload[]>('/api/images', { method: 'POST', body });
};
export const managementApi = {
  adminStats: () => apiRequest<AdminStats>('/api/admin/stats'),
  users: () => apiAllPages<AdminUser>('/api/admin/users'),
  userStatus: (id: number, status: 'ACTIVE' | 'LOCKED') => apiRequest<AdminUser>(`/api/admin/users/${id}/status`, { method: 'PATCH', body: json({ status }) }),
  resetPassword: (id: number) => apiRequest<{ temporaryPassword: string }>(`/api/admin/users/${id}/reset-password`, { method: 'POST' }),
  adminNews: () => apiAllPages<NewsDetailDto>('/api/admin/news'),
  createNews: (input: { title: string; type: string; summary?: string; content: string; coverImageId?: number; status?: string }) => apiRequest<NewsDetailDto>('/api/admin/news', { method: 'POST', body: json(input) }),
  updateNews: (id: number, input: Partial<{ title: string; type: string; summary: string; content: string; coverImageId: number | null; status: string }>) => apiRequest<NewsDetailDto>(`/api/admin/news/${id}`, { method: 'PATCH', body: json(input) }),
  deleteNews: (id: number) => apiRequest<void>(`/api/admin/news/${id}`, { method: 'DELETE' }),
  createCategory: (name: string, defaultUnit: string) => apiRequest<CategoryDto>('/api/admin/categories', { method: 'POST', body: json({ name, defaultUnit }) }),
  updateCategory: (id: number, name: string) => apiRequest<CategoryDto>(`/api/admin/categories/${id}`, { method: 'PATCH', body: json({ name }) }),
  adminQuotes: () => apiAllPages<QuoteSummary>('/api/admin/quotes'),
  workshop: () => apiRequest<OwnWorkshop>('/api/artisan/workshop'),
  updateWorkshop: (input: Partial<OwnWorkshop>) => apiRequest<OwnWorkshop>('/api/artisan/workshop', { method: 'PATCH', body: json(input) }),
  workshopImages: (images: { imageId: number; caption?: string }[]) => apiRequest<OwnWorkshop>('/api/artisan/workshop/images', { method: 'PUT', body: json(images) }),
  createCertificate: (input: { name: string; issuer?: string; imageId?: number }) => apiRequest<unknown>('/api/artisan/certificates', { method: 'POST', body: json(input) }),
  deleteCertificate: (id: number) => apiRequest<void>(`/api/artisan/certificates/${id}`, { method: 'DELETE' }),
  products: () => apiAllPages<OwnProduct>('/api/artisan/products'),
  createProduct: (input: Record<string, unknown>) => apiRequest<OwnProduct>('/api/artisan/products', { method: 'POST', body: json(input) }),
  updateProduct: (id: number, input: Record<string, unknown>) => apiRequest<OwnProduct>(`/api/artisan/products/${id}`, { method: 'PATCH', body: json(input) }),
  deleteProduct: (id: number) => apiRequest<void>(`/api/artisan/products/${id}`, { method: 'DELETE' }),
  batches: () => apiAllPages<OwnBatch>('/api/artisan/batches'),
  createBatch: (input: Record<string, unknown>) => apiRequest<OwnBatch>('/api/artisan/batches', { method: 'POST', body: json(input) }),
  batch: (code: string) => apiRequest<OwnBatch>(`/api/artisan/batches/${encodeURIComponent(code)}`),
  batchTemplate: (code: string) => apiRequest<{ name: string; material: string | null; pattern: string | null; story: string | null; stages: { stage: string; title: string }[] }>(`/api/artisan/batches/${encodeURIComponent(code)}/template`),
  stages: () => apiRequest<Stage[]>('/api/batches/stages'),
  addMilestone: (code: string, input: Record<string, unknown>) => apiRequest<OwnBatch>(`/api/artisan/batches/${encodeURIComponent(code)}/milestones`, { method: 'POST', body: json(input) }),
  updateMilestone: (code: string, id: number, input: Record<string, unknown>) => apiRequest<OwnBatch>(`/api/artisan/batches/${encodeURIComponent(code)}/milestones/${id}`, { method: 'PATCH', body: json(input) }),
  deleteMilestone: (code: string, id: number) => apiRequest<void>(`/api/artisan/batches/${encodeURIComponent(code)}/milestones/${id}`, { method: 'DELETE' }),
  orderMilestones: (code: string, ids: number[]) => apiRequest<OwnBatch>(`/api/artisan/batches/${encodeURIComponent(code)}/milestones/order`, { method: 'PUT', body: json({ ids }) }),
  completeBatch: (code: string, completedOn: string) => apiRequest<OwnBatch>(`/api/artisan/batches/${encodeURIComponent(code)}/complete`, { method: 'POST', body: json({ completedOn }) }),
  openQuotes: () => apiAllPages<ArtisanQuote>('/api/artisan/quotes/open'),
  ownQuotes: () => apiAllPages<ArtisanQuote>('/api/artisan/quotes'),
  quote: (code: string) => apiRequest<QuoteDetail>(`/api/quotes/${encodeURIComponent(code)}`),
  bid: (code: string, unitPrice: number, deliveryDate: string, note: string) => apiRequest<QuoteDetail>(`/api/quotes/${encodeURIComponent(code)}/my-bid`, { method: 'PUT', body: json({ unitPrice, deliveryDate, note }) }),
  withdrawBid: (code: string) => apiRequest<void>(`/api/quotes/${encodeURIComponent(code)}/my-bid`, { method: 'DELETE' }),
  startProduction: (code: string, version: number) => apiRequest<QuoteDetail>(`/api/quotes/${encodeURIComponent(code)}/start-production`, { method: 'POST', body: json({ version }) }),
  attachBatch: (code: string, batchId: number) => apiRequest<QuoteDetail>(`/api/quotes/${encodeURIComponent(code)}/batches`, { method: 'POST', body: json({ batchId }) }),
  detachBatch: (code: string, batchCode: string) => apiRequest<void>(`/api/quotes/${encodeURIComponent(code)}/batches/${encodeURIComponent(batchCode)}`, { method: 'DELETE' }),
};
