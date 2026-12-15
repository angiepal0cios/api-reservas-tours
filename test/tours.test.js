import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { futureDate, startApi } from './helpers.js';

describe('Tours', () => {
  let api;
  let admin;
  let customer;
  before(async () => {
    api = await startApi();
    admin = await api.loginAsAdmin();
    customer = await api.registerCustomer('cliente@correo.test');
  });
  after(() => api.close());

  const newTour = { title: 'Lima Colonial', location: 'Lima', price: 90, durationHours: 4, capacity: 15 };

  it('solo el admin puede crear tours', async () => {
    assert.equal((await api.request('POST', '/api/tours', { body: newTour })).status, 401);
    assert.equal((await api.request('POST', '/api/tours', { body: newTour, token: customer })).status, 403);
    assert.equal((await api.request('POST', '/api/tours', { body: newTour, token: admin })).status, 201);
  });

  it('indica qué campos son inválidos', async () => {
    const { status, body } = await api.request('POST', '/api/tours', {
      body: { ...newTour, price: -5, capacity: 0 },
      token: admin,
    });
    assert.equal(status, 400);
    assert.deepEqual(body.details.map((detail) => detail.campo).sort(), ['capacity', 'price']);
  });

  it('filtra por ubicación y pagina los resultados', async () => {
    for (let i = 1; i <= 3; i++) await api.createTour({ title: `Tour ${i}`, location: 'Cusco' });
    const { body } = await api.request('GET', '/api/tours?location=cusco&page=2&limit=2');
    assert.equal(body.total, 3);
    assert.deepEqual(body.data.map((tour) => tour.title), ['Tour 3']);
  });

  it('trata la búsqueda como texto, no como SQL', async () => {
    const attack = encodeURIComponent("' OR 1=1 --");
    const { status, body } = await api.request('GET', `/api/tours?location=${attack}`);
    assert.equal(status, 200);
    assert.equal(body.total, 0);
  });

  it('no permite eliminar un tour que tiene reservas', async () => {
    const tour = await api.createTour();
    await api.request('POST', '/api/bookings', {
      body: { tourId: tour.id, tourDate: futureDate(), people: 1 },
      token: customer,
    });
    assert.equal((await api.request('DELETE', `/api/tours/${tour.id}`, { token: admin })).status, 409);
  });
});
