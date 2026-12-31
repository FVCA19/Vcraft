// Route /api/artisan/certificates: chỉ nghệ nhân, thao tác trên chứng nhận của xưởng mình.
import { Router } from 'express';
import * as controller from './certificates.controller.js';
import { createCertificateSchema, updateCertificateSchema } from './certificates.schema.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, requireActiveArtisan } from '../../middlewares/auth.js';
import { idParams } from '../../utils/schemas.js';

const router = Router();

router.use(requireAuth, requireActiveArtisan);

// POST /api/artisan/certificates — Nghệ nhân — Thêm chứng nhận
router.post('/', validate({ body: createCertificateSchema }), controller.create);

// PATCH /api/artisan/certificates/:id — Nghệ nhân — Sửa chứng nhận
router.patch('/:id', validate({ params: idParams, body: updateCertificateSchema }), controller.update);

// DELETE /api/artisan/certificates/:id — Nghệ nhân — Xóa chứng nhận
router.delete('/:id', validate({ params: idParams }), controller.remove);

export default router;
