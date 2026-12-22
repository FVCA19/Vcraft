import { apiAllPages, apiRequest } from './api';

export type NewsType = 'GIA_NGUYEN_LIEU' | 'LICH_CAT_DIEN' | 'CHINH_SACH' | 'SU_KIEN';
export interface NewsCardDto {
  id: number; slug: string; title: string; type: NewsType;
  summary: string | null; coverUrl: string | null; isPinned: boolean;
  publishedAt: string | null;
}
export interface NewsDetailDto extends NewsCardDto { content: string; status: 'DRAFT' | 'PUBLISHED' | 'HIDDEN' }

export const newsApi = {
  list: () => apiAllPages<NewsCardDto>('/api/news'),
  detail: (slug: string) => apiRequest<NewsDetailDto>(`/api/news/${encodeURIComponent(slug)}`),
};
