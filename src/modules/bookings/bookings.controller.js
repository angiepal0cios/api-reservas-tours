import { bookingsService } from './bookings.service.js';

export const bookingsController = {
  async create(req, res) {
    res.status(201).json(await bookingsService.create(req.user.id, req.validated.body));
  },

  async listMine(req, res) {
    res.json(await bookingsService.listForUser(req.user.id));
  },

  async cancel(req, res) {
    res.json(await bookingsService.cancel(req.user, req.validated.params.id));
  },
};
