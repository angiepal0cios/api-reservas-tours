import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { tourIdParams, listToursQuery, createTourSchema, updateTourSchema } from './tours.schemas.js';
import { toursController } from './tours.controller.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('admin')];

// Públicas
router.get('/', validate({ query: listToursQuery }), toursController.list);
router.get('/:id', validate({ params: tourIdParams }), toursController.get);

// Solo administradores
router.post('/', ...adminOnly, validate({ body: createTourSchema }), toursController.create);
router.put('/:id', ...adminOnly, validate({ params: tourIdParams, body: updateTourSchema }), toursController.update);
router.delete('/:id', ...adminOnly, validate({ params: tourIdParams }), toursController.remove);

export default router;
