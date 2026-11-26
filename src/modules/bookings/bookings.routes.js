import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { bookingIdParams, createBookingSchema } from './bookings.schemas.js';
import { bookingsController } from './bookings.controller.js';

const router = Router();

// Todas las rutas de reservas requieren haber iniciado sesión.
router.use(requireAuth);

router.post('/', validate({ body: createBookingSchema }), bookingsController.create);
router.get('/me', bookingsController.listMine);
router.patch('/:id/cancel', validate({ params: bookingIdParams }), bookingsController.cancel);

export default router;
