// Servicio: lógica de negocio de autenticación. No sabe nada de HTTP ni de SQL.
import jwt from 'jsonwebtoken';
import { config } from '../../config.js';
import { HttpError } from '../../utils/httpError.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import { usersRepository } from '../../repositories/index.js';

function signToken(user) {
  return jwt.sign({ role: user.role }, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: config.jwtExpiresIn,
    algorithm: 'HS256',
  });
}

export const authService = {
  async register({ name, email, password }) {
    if (await usersRepository.findByEmail(email)) {
      throw new HttpError(409, 'El correo ya está registrado');
    }
    const user = await usersRepository.create({ name, email, passwordHash: await hashPassword(password) });
    return { user, token: signToken(user) };
  },

  async login({ email, password }) {
    const found = await usersRepository.findByEmail(email);
    // Mismo mensaje si el correo no existe o la contraseña es incorrecta: no revelamos qué correos están registrados.
    if (!found || !(await verifyPassword(password, found.passwordHash))) {
      throw new HttpError(401, 'Correo o contraseña incorrectos');
    }
    const { passwordHash, ...user } = found;
    return { user, token: signToken(user) };
  },

  async me(userId) {
    const user = await usersRepository.findById(userId);
    if (!user) throw new HttpError(404, 'Usuario no encontrado');
    return user;
  },
};
