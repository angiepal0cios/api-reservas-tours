// Punto único desde el que los servicios obtienen los repositorios.
// Según DB_DRIVER se carga la versión de SQLite o la de DynamoDB; los servicios no notan la diferencia.
// Se usa import dinámico para que en AWS Lambda ni siquiera se cargue el código de SQLite.
import { config } from '../config.js';

const repositories =
  config.dbDriver === 'dynamodb' ? await import('./dynamodb/index.js') : await import('./sqlite/index.js');

export const { usersRepository, toursRepository, bookingsRepository } = repositories;
