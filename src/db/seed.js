// Datos iniciales: un usuario administrador (desde .env) y algunos tours de ejemplo.
import { db } from './database.js';
import { config } from '../config.js';
import { hashPassword } from '../utils/password.js';
import { usersRepository } from '../modules/users/users.repository.js';
import { toursRepository } from '../modules/tours/tours.repository.js';

const SAMPLE_TOURS = [
  {
    title: 'Machu Picchu Full Day',
    description: 'Tren desde Ollantaytambo, bus a la ciudadela y visita guiada.',
    location: 'Cusco',
    price: 950,
    durationHours: 14,
    capacity: 20,
  },
  {
    title: 'Sobrevuelo a las Líneas de Nazca',
    description: 'Vuelo de 35 minutos sobre las figuras más conocidas.',
    location: 'Ica',
    price: 480,
    durationHours: 3,
    capacity: 12,
  },
  {
    title: 'Islas Ballestas y Reserva de Paracas',
    description: 'Paseo en lancha para ver lobos marinos y pingüinos de Humboldt.',
    location: 'Ica',
    price: 120,
    durationHours: 5,
    capacity: 30,
  },
  {
    title: 'Lima Colonial y Barranco',
    description: 'Recorrido a pie por el Centro Histórico y el barrio bohemio de Barranco.',
    location: 'Lima',
    price: 90,
    durationHours: 4,
    capacity: 15,
  },
];

export async function seedDatabase() {
  const { email, password } = config.admin;
  if (email && password && !usersRepository.findByEmail(email)) {
    usersRepository.create({
      name: 'Administrador',
      email,
      passwordHash: await hashPassword(password),
      role: 'admin',
    });
    console.log(`Usuario admin creado: ${email}`);
  }

  const { total } = db.prepare('SELECT COUNT(*) AS total FROM tours').get();
  if (total === 0) {
    for (const tour of SAMPLE_TOURS) toursRepository.create(tour);
    console.log(`${SAMPLE_TOURS.length} tours de ejemplo creados`);
  }
}
