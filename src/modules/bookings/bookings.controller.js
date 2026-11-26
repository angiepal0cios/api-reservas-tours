import { bookingsService } from './bookings.service.js';

export const bookingsController = {
  create(req, res) {
    res.status(201).json(bookingsService.create(req.user.id, req.validated.body));
  },

  listMine(req, res) {
    res.json(bookingsService.listForUser(req.user.id));
  },

  cancel(req, res) {
    res.json(bookingsService.cancel(req.user, req.validated.params.id));
  },
};
