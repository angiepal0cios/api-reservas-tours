import { db } from '../../db/database.js';

// La base usa snake_case; la API responde en camelCase.
const COLUMNS = {
  title: 'title',
  description: 'description',
  location: 'location',
  price: 'price',
  durationHours: 'duration_hours',
  capacity: 'capacity',
  imageUrl: 'image_url',
};

function toTour(row) {
  if (!row) return undefined;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    location: row.location,
    price: row.price,
    durationHours: row.duration_hours,
    capacity: row.capacity,
    imageUrl: row.image_url,
    createdAt: row.created_at,
  };
}

export const toursRepository = {
  async findAll({ location, minPrice, maxPrice, page, limit }) {
    // Cada filtro que venga agrega su condición y su valor, en el mismo orden.
    const conditions = [];
    const params = [];

    if (location) {
      conditions.push('location LIKE ?');
      params.push(`%${location}%`);
    }
    if (minPrice !== undefined) {
      conditions.push('price >= ?');
      params.push(minPrice);
    }
    if (maxPrice !== undefined) {
      conditions.push('price <= ?');
      params.push(maxPrice);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { total } = db.prepare(`SELECT COUNT(*) AS total FROM tours ${where}`).get(...params);
    const rows = db
      .prepare(`SELECT * FROM tours ${where} ORDER BY id LIMIT ? OFFSET ?`)
      .all(...params, limit, (page - 1) * limit);
    return { data: rows.map(toTour), page, limit, total };
  },
  

  async findById(id) {
    return toTour(db.prepare('SELECT * FROM tours WHERE id = ?').get(id));
  },

  async count() {
    return db.prepare('SELECT COUNT(*) AS total FROM tours').get().total;
  },

  async create(tour) {
    const result = db
      .prepare(
        `INSERT INTO tours (title, description, location, price, duration_hours, capacity, image_url)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        tour.title,
        tour.description ?? '',
        tour.location,
        tour.price,
        tour.durationHours,
        tour.capacity,
        tour.imageUrl ?? null,
      );
    return toursRepository.findById(Number(result.lastInsertRowid));
  },

  async update(id, changes) {
    // Solo se arma el SET con columnas conocidas: nunca se concatena texto que venga del usuario.
    const entries = Object.entries(changes).filter(([key, value]) => key in COLUMNS && value !== undefined);
    if (entries.length > 0) {
      const set = entries.map(([key]) => `${COLUMNS[key]} = ?`).join(', ');
      db.prepare(`UPDATE tours SET ${set} WHERE id = ?`).run(...entries.map(([, value]) => value), id);
    }
    return toursRepository.findById(id);
  },

  async delete(id) {
    return db.prepare('DELETE FROM tours WHERE id = ?').run(id).changes > 0;
  },
};
