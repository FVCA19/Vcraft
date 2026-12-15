// Controller /api/me/*: đọc request, gọi service và trả response.
import * as meService from './me.service.js';
import { ok, noContent } from '../../utils/response.js';

export async function updateMe(req, res) {
  ok(res, await meService.updateMe(req.user.id, req.validated.body));
}

export async function changePassword(req, res) {
  await meService.changePassword(req.user.id, req.validated.body, req.sessionID);
  noContent(res);
}
