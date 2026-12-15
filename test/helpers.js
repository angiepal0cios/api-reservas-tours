// Prepara una API de prueba: base de datos en memoria y un puerto libre.
// Las variables se definen ANTES de importar la app, porque config.js las lee al cargarse.
import { randomBytes } from 'node:crypto';

process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.DB_DRIVER = 'sqlite';
process.env.DB_FILE = ':memory:';

const { createApp } = await import('../src/app.js');
const { usersRepository, toursRepository } = await import('../src/repositories/index.js');
const { hashPassword } = await import('../src/utils/password.js');

export const PASSWORD = 'clave-de-prueba';

// Fecha futura en formato AAAA-MM-DD, para que las pruebas no caduquen.
export function futureDate(days = 30) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export async function startApi() {
  const server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://localhost:${server.address().port}`;

  async function request(method, path, { body, token } = {}) {
    const response = await fetch(baseUrl + path, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : undefined };
  }

  return {
    request,
    close: () => new Promise((resolve) => server.close(resolve)),

    async registerCustomer(email) {
      const { body } = await request('POST', '/api/auth/register', {
        body: { name: 'Cliente de prueba', email, password: PASSWORD },
      });
      return body.token;
    },

    // El registro público solo crea clientes; el admin se crea directo en la base.
    async loginAsAdmin() {
      const email = 'admin@reservas.test';
      await usersRepository.create({
        name: 'Admin',
        email,
        passwordHash: await hashPassword(PASSWORD),
        role: 'admin',
      });
      const { body } = await request('POST', '/api/auth/login', { body: { email, password: PASSWORD } });
      return body.token;
    },

    createTour: (changes = {}) =>
      toursRepository.create({
        title: 'Islas Ballestas',
        location: 'Ica',
        price: 120,
        durationHours: 5,
        capacity: 10,
        ...changes,
      }),
  };
}
