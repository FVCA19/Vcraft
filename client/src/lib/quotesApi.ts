import { apiAllPages, apiRequest } from './api';

export type QuoteStatus = 'DRAFT' | 'SENT' | 'BIDDING' | 'ACCEPTED' | 'IN_PRODUCTION' | 'DELIVERED' | 'CANCELLED';
export type Unit = 'MET' | 'CHIEC' | 'BO';
export interface CategoryRef { id: number; slug: string; name: string }
export interface QuoteInput {
  categoryId: number; title: string; description: string; quantity: number; unit: Unit;
  budgetMax: number | null; neededBy: string; biddingClosesAt: string;
  deliveryAddress: string; imageIds: number[];
}
export interface QuoteSummary {
  code: string; title: string; category: CategoryRef; quantity: number; unit: Unit;
  neededBy: string; biddingClosesAt: string; status: QuoteStatus; version: number;
  createdAt: string; bidCount?: number;
}
export interface Bid {
  id: number; workshop: { id: number; slug: string; name: string };
  unitPrice: number; totalPrice: number; deliveryDate: string; note: string | null;
  status: 'SUBMITTED' | 'WITHDRAWN' | 'ACCEPTED' | 'REJECTED'; updatedAt: string;
}
export interface QuoteHistoryItem {
  fromStatus: QuoteStatus | null; toStatus: QuoteStatus; actorName: string | null;
  note: string | null; createdAt: string;
}
export interface BatchRef { id: number; code: string; name: string; status: 'IN_PROGRESS' | 'COMPLETED' }
export interface QuoteDetail extends QuoteSummary {
  viewerRole: 'OWNER' | 'ARTISAN' | 'WINNER' | 'ADMIN';
  description: string; budgetMax: number | null; deliveryAddress: string | null;
  images: { id: number; thumbUrl: string; mediumUrl: string }[];
  buyer: { fullName: string; phone: string | null; email: string | null };
  acceptedBidId: number | null; bids: Bid[]; history: QuoteHistoryItem[]; batches: BatchRef[];
  myBid?: Bid | null;
}
export interface Category { id: number; name: string; slug: string; defaultUnit: Unit }

const json = (value: unknown) => JSON.stringify(value);
const quotePath = (code: string) => `/api/quotes/${encodeURIComponent(code)}`;

export const quotesApi = {
  categories: () => apiRequest<Category[]>('/api/categories'),
  list: (status?: QuoteStatus) => apiAllPages<QuoteSummary>(`/api/quotes${status ? `?status=${status}` : ''}`),
  detail: (code: string) => apiRequest<QuoteDetail>(quotePath(code)),
  create: (input: QuoteInput) => apiRequest<QuoteDetail>('/api/quotes', { method: 'POST', body: json(input) }),
  update: (code: string, input: QuoteInput) => apiRequest<QuoteDetail>(quotePath(code), { method: 'PATCH', body: json(input) }),
  send: (code: string, version: number) => apiRequest<QuoteDetail>(`${quotePath(code)}/send`, { method: 'POST', body: json({ version }) }),
  accept: (code: string, bidId: number, version: number) => apiRequest<QuoteDetail>(`${quotePath(code)}/accept`, { method: 'POST', body: json({ bidId, version }) }),
  cancel: (code: string, version: number, reason: string) => apiRequest<QuoteDetail>(`${quotePath(code)}/cancel`, { method: 'POST', body: json({ version, reason }) }),
  confirmDelivery: (code: string, version: number) => apiRequest<QuoteDetail>(`${quotePath(code)}/confirm-delivery`, { method: 'POST', body: json({ version }) }),
  uploadImages: (files: File[]) => {
    const body = new FormData();
    files.forEach((file) => body.append('files', file));
    return apiRequest<{ id: number; thumbUrl: string }[]>('/api/images', { method: 'POST', body });
  },
};
