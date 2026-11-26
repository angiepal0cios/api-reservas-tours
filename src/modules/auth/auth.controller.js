// Controlador: recibe la petición HTTP, llama al servicio y responde. Nada de lógica de negocio aquí.
import { authService } from './auth.service.js';

export const authController = {
  async register(req, res) {
    res.status(201).json(await authService.register(req.validated.body));
  },

  async login(req, res) {
    res.json(await authService.login(req.validated.body));
  },

  async me(req, res) {
    res.json(await authService.me(req.user.id));
  },
};
