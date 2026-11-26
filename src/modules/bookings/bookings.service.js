import { HttpError } from '../../utils/httpError.js';
import { bookingsRepository } from './bookings.repository.js';
import { toursRepository } from '../tours/tours.repository.js';

// Fecha de hoy en hora de Lima, en formato AAAA-MM-DD.
function todayInLima() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
}

export const bookingsService = {
  create(userId, { tourId, tourDate, people }) {
    const tour = toursRepository.findById(tourId);
    if (!tour) throw new HttpError(404, 'Tour no encontrado');

    if (tourDate < todayInLima()) {
      throw new HttpError(400, 'No puedes reservar para una fecha pasada');
    }

    // Revisar cupos y crear la reserva ocurre sin pausas (SQLite síncrono),
    // así dos peticiones no pueden reservar el mismo último cupo.
    const available = tour.capacity - bookingsRepository.peopleBooked(tourId, tourDate);
    if (people > available) {
      throw new HttpError(409, `Solo quedan ${available} cupos para esa fecha`);
    }

    const totalPrice = Math.round(tour.price * people * 100) / 100;
    return bookingsRepository.create({ userId, tourId, tourDate, people, totalPrice });
  },

  listForUser(userId) {
    return bookingsRepository.findByUser(userId);
  },

  cancel(user, bookingId) {
    const booking = bookingsRepository.findById(bookingId);
    // Si la reserva es de otra persona respondemos 404, para no revelar que existe.
    if (!booking || (booking.userId !== user.id && user.role !== 'admin')) {
      throw new HttpError(404, 'Reserva no encontrada');
    }
    if (booking.status === 'cancelled') {
      throw new HttpError(409, 'La reserva ya está cancelada');
    }
    return bookingsRepository.updateStatus(bookingId, 'cancelled');
  },
};
