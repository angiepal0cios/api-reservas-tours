import { db } from '../../db/database.js';
import { CapacityError } from '../errors.js';

const SELECT_WITH_TOUR = `
  SELECT b.*, t.title AS tour_title
  FROM bookings b
  JOIN tours t ON t.id = b.tour_id
`;

function toBooking(row) {
  if (!row) return undefined;
  return {
    id: row.id,
    userId: row.user_id,
    tourId: row.tour_id,
    tourTitle: row.tour_title,
    tourDate: row.tour_date,
    people: row.people,
    totalPrice: row.total_price,
    status: row.status,
    createdAt: row.created_at,
  };
}

function peopleBookedSync(tourId, tourDate) {
  return db
    .prepare(
      `SELECT COALESCE(SUM(people), 0) AS total FROM bookings
       WHERE tour_id = ? AND tour_date = ? AND status = 'confirmed'`,
    )
    .get(tourId, tourDate).total;
}

export const bookingsRepository = {
  async findById(id) {
    return toBooking(db.prepare(`${SELECT_WITH_TOUR} WHERE b.id = ?`).get(id));
  },

  async findByUser(userId) {
    return db
      .prepare(`${SELECT_WITH_TOUR} WHERE b.user_id = ? ORDER BY b.tour_date DESC, b.id DESC`)
      .all(userId)
      .map(toBooking);
  },

  // Personas con reserva confirmada para un tour en una fecha.
  async peopleBooked(tourId, tourDate) {
    return peopleBookedSync(tourId, tourDate);
  },

  async countByTour(tourId) {
    return db.prepare('SELECT COUNT(*) AS total FROM bookings WHERE tour_id = ?').get(tourId).total;
  },

  // Revisar cupos e insertar ocurre dentro de una transacción:
  // dos reservas al mismo tiempo no pueden quedarse con el mismo último cupo.
  async create({ userId, tourId, tourDate, people, totalPrice, capacity }) {
    let id;
    db.exec('BEGIN IMMEDIATE');
    try {
      const booked = peopleBookedSync(tourId, tourDate);
      if (booked + people > capacity) throw new CapacityError(capacity - booked);
      const result = db
        .prepare('INSERT INTO bookings (user_id, tour_id, tour_date, people, total_price) VALUES (?, ?, ?, ?, ?)')
        .run(userId, tourId, tourDate, people, totalPrice);
      id = Number(result.lastInsertRowid);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    return bookingsRepository.findById(id);
  },

  // Devuelve la reserva cancelada, o null si ya no estaba confirmada.
  async cancel(booking) {
    const { changes } = db
      .prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'")
      .run(booking.id);
    return changes > 0 ? bookingsRepository.findById(booking.id) : null;
  },
};
