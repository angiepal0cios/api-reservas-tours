import { HttpError } from '../../utils/httpError.js';
import { toursRepository } from './tours.repository.js';
import { bookingsRepository } from '../bookings/bookings.repository.js';

export const toursService = {
  list(filters) {
    return toursRepository.findAll(filters);
  },

  get(id) {
    const tour = toursRepository.findById(id);
    if (!tour) throw new HttpError(404, 'Tour no encontrado');
    return tour;
  },

  create(data) {
    return toursRepository.create(data);
  },

  update(id, changes) {
    toursService.get(id);
    return toursRepository.update(id, changes);
  },

  remove(id) {
    toursService.get(id);
    if (bookingsRepository.countByTour(id) > 0) {
      throw new HttpError(409, 'No se puede eliminar un tour que tiene reservas');
    }
    toursRepository.delete(id);
  },
};
