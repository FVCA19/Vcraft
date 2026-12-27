// Controller /api/artisan/certificates: đọc request, gọi service và trả response.
import * as certificatesService from './certificates.service.js';
import { ok, created, noContent } from '../../utils/response.js';

export async function create(req, res) {
  created(res, await certificatesService.createCertificate(req.user, req.validated.body));
}

export async function update(req, res) {
  ok(res, await certificatesService.updateCertificate(req.user, req.validated.params.id, req.validated.body));
}

export async function remove(req, res) {
  await certificatesService.deleteCertificate(req.user, req.validated.params.id);
  noContent(res);
}
