// Trả đúng loại phản hồi cho từng thao tác nhật ký.
import { ok, created, noContent } from '../../utils/response.js';
import * as service from './journal.service.js';

export async function template(req, res) {
  ok(res, await service.template(req.user.workshopId, req.validated.params.code));
}

export function change(action) {
  return async (req, res) => {
    const result = await service.mutate(req.user, req.validated.params, action, req.validated.body);
    if (action === 'delete') return noContent(res);
    if (action === 'create') return created(res, result);
    ok(res, result);
  };
}
