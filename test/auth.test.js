import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PASSWORD, startApi } from './helpers.js';

describe('Autenticación', () => {
  let api;
  before(async () => { api = await startApi(); });
  after(() => api.close());

  const ana = { name: 'Ana', email: 'ana@correo.test', password: PASSWORD };

  it('registra un usuario y nunca devuelve la contraseña ni su hash', async () => {
    const { status, body } = await api.request('POST', '/api/auth/register', { body: ana });
    assert.equal(status, 201);
    assert.equal(body.user.email, ana.email);
    assert.ok(body.token);
    assert.equal(body.user.password, undefined);
    assert.equal(body.user.passwordHash, undefined);
  });

  it('ignora el rol si alguien intenta registrarse como admin', async () => {
    const { body } = await api.request('POST', '/api/auth/register', {
      body: { ...ana, email: 'intruso@correo.test', role: 'admin' },
    });
    assert.equal(body.user.role, 'customer');
  });

  it('rechaza un correo ya registrado, aunque cambien las mayúsculas', async () => {
    const { status } = await api.request('POST', '/api/auth/register', {
      body: { ...ana, email: 'ANA@correo.test' },
    });
    assert.equal(status, 409);
  });

  it('responde igual si falla el correo o la contraseña, para no revelar quién está registrado', async () => {
    const wrongPassword = await api.request('POST', '/api/auth/login', {
      body: { email: ana.email, password: 'otra-clave' },
    });
    const unknownEmail = await api.request('POST', '/api/auth/login', {
      body: { email: 'nadie@correo.test', password: PASSWORD },
    });
    assert.equal(wrongPassword.status, 401);
    assert.deepEqual(wrongPassword, unknownEmail);
  });

  it('rechaza las peticiones sin token o con un token alterado', async () => {
    const { body } = await api.request('POST', '/api/auth/login', { body: ana });
    const [header, , signature] = body.token.split('.');
    const fakePayload = Buffer.from(JSON.stringify({ sub: '1', role: 'admin' })).toString('base64url');

    assert.equal((await api.request('GET', '/api/auth/me', { token: body.token })).status, 200);
    assert.equal((await api.request('GET', '/api/auth/me')).status, 401);
    const altered = await api.request('GET', '/api/auth/me', { token: `${header}.${fakePayload}.${signature}` });
    assert.equal(altered.status, 401);
  });
});
