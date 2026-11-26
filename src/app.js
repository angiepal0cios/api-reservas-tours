// Arma la aplicación Express. Está separada de server.js para poder reutilizarla
// en pruebas y, en la semana 4, dentro de AWS Lambda.
import express from 'express';
import authRoutes from './modules/auth/auth.routes.js';
import toursRoutes from './modules/tours/tours.routes.js';
import bookingsRoutes from './modules/bookings/bookings.routes.js';
import { notFound, errorHandler } from './middlewares/errorHandler.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/tours', toursRoutes);
  app.use('/api/bookings', bookingsRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
