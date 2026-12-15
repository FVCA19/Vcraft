// Controller /api/images: đọc request, gọi service, trả response.
import * as imagesService from './images.service.js';
import { created, noContent } from '../../utils/response.js';

export async function upload(req, res) {
  created(res, await imagesService.uploadImages(req.user.id, req.files));
}

export async function remove(req, res) {
  await imagesService.deleteImage(req.user.id, req.validated.params.id);
  noContent(res);
}
