import { db } from '../../db/database.js';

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

export const bookingsRepository = {
  findById(id) {
    return toBooking(db.prepare(`${SELECT_WITH_TOUR} WHERE b.id = ?`).get(id));
  },

  findByUser(userId) {
    return db
      .prepare(`${SELECT_WITH_TOUR} WHERE b.user_id = ? ORDER BY b.tour_date DESC, b.id DESC`)
      .all(userId)
      .map(toBooking);
  },

  // Personas con reserva confirmada para un tour en una fecha.
  peopleBooked(tourId, tourDate) {
    return db
      .prepare(
        `SELECT COALESCE(SUM(people), 0) AS total FROM bookings
         WHERE tour_id = ? AND tour_date = ? AND status = 'confirmed'`,
      )
      .get(tourId, tourDate).total;
  },

  countByTour(tourId) {
    return db.prepare('SELECT COUNT(*) AS total FROM bookings WHERE tour_id = ?').get(tourId).total;
  },

  create({ userId, tourId, tourDate, people, totalPrice }) {
    const result = db
      .prepare('INSERT INTO bookings (user_id, tour_id, tour_date, people, total_price) VALUES (?, ?, ?, ?, ?)')
      .run(userId, tourId, tourDate, people, totalPrice);
    return bookingsRepository.findById(Number(result.lastInsertRowid));
  },

  updateStatus(id, status) {
    db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, id);
    return bookingsRepository.findById(id);
  },
};
