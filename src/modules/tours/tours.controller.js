import { toursService } from './tours.service.js';

export const toursController = {
  async list(req, res) {
    res.json(await toursService.list(req.validated.query));
  },

  async get(req, res) {
    res.json(await toursService.get(req.validated.params.id));
  },

  async create(req, res) {
    res.status(201).json(await toursService.create(req.validated.body));
  },

  async update(req, res) {
    res.json(await toursService.update(req.validated.params.id, req.validated.body));
  },

  async remove(req, res) {
    await toursService.remove(req.validated.params.id);
    res.status(204).end();
  },
};
