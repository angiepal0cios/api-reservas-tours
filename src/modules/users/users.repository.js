// Repositorio: la única capa que escribe SQL para la tabla users.
import { db } from '../../db/database.js';

const PUBLIC_COLUMNS = 'id, name, email, role, created_at AS createdAt';

export const usersRepository = {
  // Incluye password_hash: úsalo solo para el login.
  findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  findById(id) {
    return db.prepare(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(id);
  },

  create({ name, email, passwordHash, role = 'customer' }) {
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, role);
    return usersRepository.findById(Number(result.lastInsertRowid));
  },
};
