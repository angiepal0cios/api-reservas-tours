import { HttpError } from '../../utils/httpError.js';
import { bookingsRepository, toursRepository } from '../../repositories/index.js';
import { CapacityError } from '../../repositories/errors.js';

// Fecha de hoy en hora de Lima, en formato AAAA-MM-DD.
function todayInLima() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
}

export const bookingsService = {
  async create(userId, { tourId, tourDate, people }) {
    const tour = await toursRepository.findById(tourId);
    if (!tour) throw new HttpError(404, 'Tour no encontrado');

    if (tourDate < todayInLima()) {
      throw new HttpError(400, 'No puedes reservar para una fecha pasada');
    }

    const totalPrice = Math.round(tour.price * people * 100) / 100;
    try {
      // El repositorio revisa los cupos y crea la reserva de forma atómica (transacción).
      return await bookingsRepository.create({
        userId,
        tourId,
        tourTitle: tour.title,
        tourDate,
        people,
        totalPrice,
        capacity: tour.capacity,
      });
    } catch (error) {
      if (error instanceof CapacityError) {
        throw new HttpError(409, `Solo quedan ${error.available} cupos para esa fecha`);
      }
      throw error;
    }
  },

  listForUser(userId) {
    return bookingsRepository.findByUser(userId);
  },

  async cancel(user, bookingId) {
    const booking = await bookingsRepository.findById(bookingId);
    // Si la reserva es de otra persona respondemos 404, para no revelar que existe.
    if (!booking || (booking.userId !== user.id && user.role !== 'admin')) {
      throw new HttpError(404, 'Reserva no encontrada');
    }
    const cancelled = booking.status === 'confirmed' ? await bookingsRepository.cancel(booking) : null;
    if (!cancelled) throw new HttpError(409, 'La reserva ya está cancelada');
    return cancelled;
  },
};
