import { HttpError } from '../../utils/httpError.js';
import { toursRepository, bookingsRepository } from '../../repositories/index.js';

export const toursService = {
  list(filters) {
    return toursRepository.findAll(filters);
  },

  async get(id) {
    const tour = await toursRepository.findById(id);
    if (!tour) throw new HttpError(404, 'Tour no encontrado');
    return tour;
  },

  create(data) {
    return toursRepository.create(data);
  },

  async update(id, changes) {
    await toursService.get(id);
    return toursRepository.update(id, changes);
  },

  async remove(id) {
    await toursService.get(id);
    if ((await bookingsRepository.countByTour(id)) > 0) {
      throw new HttpError(409, 'No se puede eliminar un tour que tiene reservas');
    }
    await toursRepository.delete(id);
  },
};
