import { apiAllPages, apiRequest } from './api';

export interface ServerNotification {
  id: number; type: string; title: string; link: string | null;
  readAt: string | null; createdAt: string;
}

export const notificationsApi = {
  list: () => apiAllPages<ServerNotification>('/api/notifications'),
  unreadCount: () => apiRequest<{ count: number }>('/api/notifications/unread-count'),
  markAllRead: () => apiRequest<void>('/api/notifications/read-all', { method: 'POST' }),
  markRead: (id: number) => apiRequest<void>(`/api/notifications/${id}/read`, { method: 'POST' }),
};
