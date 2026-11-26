import { db } from '../../db/database.js';

function toUser(row, { withHash = false } = {}) {
  if (!row) return undefined;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    ...(withHash && { passwordHash: row.password_hash }),
  };
}

export const usersRepository = {
  // Incluye passwordHash: úsalo solo para el login.
  async findByEmail(email) {
    return toUser(db.prepare('SELECT * FROM users WHERE email = ?').get(email), { withHash: true });
  },

  async findById(id) {
    return toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id));
  },

  async create({ name, email, passwordHash, role = 'customer' }) {
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, role);
    return usersRepository.findById(Number(result.lastInsertRowid));
  },
};
