import { toursService } from './tours.service.js';

export const toursController = {
  list(req, res) {
    res.json(toursService.list(req.validated.query));
  },

  get(req, res) {
    res.json(toursService.get(req.validated.params.id));
  },

  create(req, res) {
    res.status(201).json(toursService.create(req.validated.body));
  },

  update(req, res) {
    res.json(toursService.update(req.validated.params.id, req.validated.body));
  },

  remove(req, res) {
    toursService.remove(req.validated.params.id);
    res.status(204).end();
  },
};
