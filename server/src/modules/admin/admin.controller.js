// Controller /api/admin/* (trừ báo giá): đọc request, gọi service và trả response.
import * as adminService from './admin.service.js';
import { created } from '../../utils/response.js';

export async function createArtisan(req, res) {
  created(res, await adminService.createArtisan(req.validated.body));
}
