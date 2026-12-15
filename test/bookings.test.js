import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { futureDate, startApi } from './helpers.js';

describe('Reservas', () => {
  let api;
  let ana;
  let luis;
  before(async () => {
    api = await startApi();
    ana = await api.registerCustomer('ana@correo.test');
    luis = await api.registerCustomer('luis@correo.test');
  });
  after(() => api.close());

  const book = (token, tour, people, tourDate = futureDate()) =>
    api.request('POST', '/api/bookings', { body: { tourId: tour.id, tourDate, people }, token });

  it('calcula el precio total en el servidor', async () => {
    const tour = await api.createTour({ price: 99.9 });
    const { status, body } = await api.request('POST', '/api/bookings', {
      // El totalPrice que mande el cliente se ignora.
      body: { tourId: tour.id, tourDate: futureDate(), people: 3, totalPrice: 1 },
      token: ana,
    });
    assert.equal(status, 201);
    assert.equal(body.totalPrice, 299.7);
  });

  it('rechaza fechas pasadas', async () => {
    const tour = await api.createTour();
    assert.equal((await book(ana, tour, 1, '2020-01-01')).status, 400);
  });

  it('no vende más cupos de los que hay, aunque lleguen varias reservas a la vez', async () => {
    const tour = await api.createTour({ capacity: 3 });
    const results = await Promise.all(Array.from({ length: 10 }, (_, i) => book(i % 2 ? ana : luis, tour, 1)));
    const count = (status) => results.filter((result) => result.status === status).length;
    assert.equal(count(201), 3);
    assert.equal(count(409), 7);
  });

  it('cuenta los cupos de cada fecha por separado', async () => {
    const tour = await api.createTour({ capacity: 2 });
    assert.equal((await book(ana, tour, 2, futureDate(10))).status, 201);
    assert.equal((await book(luis, tour, 1, futureDate(10))).status, 409);
    assert.equal((await book(luis, tour, 2, futureDate(11))).status, 201);
  });

  it('al cancelar libera los cupos, y no se puede cancelar dos veces', async () => {
    const tour = await api.createTour({ capacity: 2 });
    const { body: booking } = await book(ana, tour, 2);
    const cancel = () => api.request('PATCH', `/api/bookings/${booking.id}/cancel`, { token: ana });

    assert.equal((await cancel()).body.status, 'cancelled');
    assert.equal((await cancel()).status, 409);
    assert.equal((await book(luis, tour, 2)).status, 201);
  });

  it('nadie puede ver ni cancelar la reserva de otra persona', async () => {
    const tour = await api.createTour();
    const { body: booking } = await book(ana, tour, 1);

    const cancelled = await api.request('PATCH', `/api/bookings/${booking.id}/cancel`, { token: luis });
    assert.equal(cancelled.status, 404);

    const { body: mine } = await api.request('GET', '/api/bookings/me', { token: luis });
    assert.ok(mine.every((item) => item.id !== booking.id));
  });
});
