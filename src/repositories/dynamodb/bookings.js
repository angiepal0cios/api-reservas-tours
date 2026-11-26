import { GetCommand, QueryCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { ddb, TABLES, nextId, now } from './client.js';
import { CapacityError } from '../errors.js';

const slotKey = (tourId, tourDate) => ({ slot: `${tourId}#${tourDate}` });

function toBooking(item) {
  if (!item) return undefined;
  return {
    id: item.id,
    userId: item.userId,
    tourId: item.tourId,
    // En NoSQL no hay JOIN: el título se copia en la reserva al crearla (desnormalización).
    tourTitle: item.tourTitle,
    tourDate: item.tourDate,
    people: item.people,
    totalPrice: item.totalPrice,
    status: item.status,
    createdAt: item.createdAt,
  };
}

function isConditionFailure(error) {
  return (
    error.name === 'TransactionCanceledException' &&
    error.CancellationReasons?.some((reason) => reason.Code === 'ConditionalCheckFailed')
  );
}

export const bookingsRepository = {
  async findById(id) {
    const { Item } = await ddb.send(new GetCommand({ TableName: TABLES.bookings, Key: { id } }));
    return toBooking(Item);
  },

  // Índice "user-index": todas las reservas de un usuario, de la fecha más lejana a la más cercana.
  async findByUser(userId) {
    const { Items = [] } = await ddb.send(
      new QueryCommand({
        TableName: TABLES.bookings,
        IndexName: 'user-index',
        KeyConditionExpression: 'userId = :userId',
        ExpressionAttributeValues: { ':userId': userId },
        ScanIndexForward: false,
      }),
    );
    return Items.sort((a, b) => b.tourDate.localeCompare(a.tourDate) || b.id - a.id).map(toBooking);
  },

  async peopleBooked(tourId, tourDate) {
    const { Item } = await ddb.send(new GetCommand({ TableName: TABLES.slots, Key: slotKey(tourId, tourDate) }));
    return Item?.booked ?? 0;
  },

  async countByTour(tourId) {
    const { Count } = await ddb.send(
      new QueryCommand({
        TableName: TABLES.bookings,
        IndexName: 'tour-index',
        KeyConditionExpression: 'tourId = :tourId',
        ExpressionAttributeValues: { ':tourId': tourId },
        Select: 'COUNT',
      }),
    );
    return Count ?? 0;
  },

  // Sumar cupos y guardar la reserva va en UNA transacción con condición:
  // si otra persona tomó los últimos cupos un instante antes, DynamoDB rechaza todo.
  async create({ userId, tourId, tourTitle, tourDate, people, totalPrice, capacity }) {
    if (people > capacity) throw new CapacityError(capacity);
    const item = {
      id: await nextId('bookings'),
      userId,
      tourId,
      tourTitle,
      tourDate,
      people,
      totalPrice,
      status: 'confirmed',
      createdAt: now(),
    };
    try {
      await ddb.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: TABLES.slots,
                Key: slotKey(tourId, tourDate),
                UpdateExpression: 'SET booked = if_not_exists(booked, :zero) + :people',
                ConditionExpression: 'attribute_not_exists(booked) OR booked <= :limit',
                ExpressionAttributeValues: { ':zero': 0, ':people': people, ':limit': capacity - people },
              },
            },
            { Put: { TableName: TABLES.bookings, Item: item, ConditionExpression: 'attribute_not_exists(id)' } },
          ],
        }),
      );
    } catch (error) {
      if (isConditionFailure(error)) {
        const booked = await bookingsRepository.peopleBooked(tourId, tourDate);
        throw new CapacityError(capacity - booked);
      }
      throw error;
    }
    return toBooking(item);
  },

  // Cambia el estado y libera los cupos en la misma transacción.
  // Devuelve null si la reserva ya no estaba confirmada.
  async cancel(booking) {
    try {
      await ddb.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: TABLES.bookings,
                Key: { id: booking.id },
                UpdateExpression: 'SET #status = :cancelled',
                ConditionExpression: '#status = :confirmed',
                ExpressionAttributeNames: { '#status': 'status' },
                ExpressionAttributeValues: { ':cancelled': 'cancelled', ':confirmed': 'confirmed' },
              },
            },
            {
              Update: {
                TableName: TABLES.slots,
                Key: slotKey(booking.tourId, booking.tourDate),
                UpdateExpression: 'SET booked = booked - :people',
                ExpressionAttributeValues: { ':people': booking.people },
              },
            },
          ],
        }),
      );
    } catch (error) {
      if (isConditionFailure(error)) return null;
      throw error;
    }
    return bookingsRepository.findById(booking.id);
  },
};
