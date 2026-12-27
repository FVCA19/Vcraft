// Controller /api/notifications: đọc request, gọi service và trả response.
import * as notificationsService from './notifications.service.js';
import { ok, noContent, paginated } from '../../utils/response.js';

export async function list(req, res) {
  const query = req.validated.query;
  const { items, total } = await notificationsService.listNotifications(req.user.id, query);
  paginated(res, items, { page: query.page, limit: query.limit, total });
}

export async function unreadCount(req, res) {
  ok(res, await notificationsService.countUnread(req.user.id));
}

export async function read(req, res) {
  await notificationsService.markRead(req.user.id, req.validated.params.id);
  noContent(res);
}

export async function readAll(req, res) {
  await notificationsService.markAllRead(req.user.id);
  noContent(res);
}
