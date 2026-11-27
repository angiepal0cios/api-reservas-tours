import { DeleteCommand, GetCommand, PutCommand, ScanCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { ddb, TABLES, nextId, now, scanAll } from './client.js';

const FIELDS = ['title', 'description', 'location', 'price', 'durationHours', 'capacity', 'imageUrl'];

function toTour(item) {
  if (!item) return undefined;
  return {
    id: item.id,
    title: item.title,
    description: item.description ?? '',
    location: item.location,
    price: item.price,
    durationHours: item.durationHours,
    capacity: item.capacity,
    imageUrl: item.imageUrl ?? null,
    createdAt: item.createdAt,
  };
}

export const toursRepository = {
  // El catálogo es pequeño, así que se lee completo y se filtra y pagina en memoria.
  // Con miles de tours convendría un índice por ubicación o un buscador como OpenSearch.
  async findAll({ location, minPrice, maxPrice, page, limit }) {
    let items = await scanAll({ command: (input) => new ScanCommand(input), input: { TableName: TABLES.tours } });
    if (location) {
      const search = location.toLowerCase();
      items = items.filter((tour) => tour.location.toLowerCase().includes(search));
    }
    if (minPrice !== undefined) {
      items = items.filter((tour) => tour.price >= minPrice);
    }
    if (maxPrice !== undefined) {
      items = items.filter((tour) => tour.price <= maxPrice);
    }


    items.sort((a, b) => a.id - b.id);
    const start = (page - 1) * limit;
    return { data: items.slice(start, start + limit).map(toTour), page, limit, total: items.length };
  },

  async findById(id) {
    const { Item } = await ddb.send(new GetCommand({ TableName: TABLES.tours, Key: { id } }));
    return toTour(Item);
  },

  async count() {
    const items = await scanAll({
      command: (input) => new ScanCommand(input),
      input: { TableName: TABLES.tours, ProjectionExpression: 'id' },
    });
    return items.length;
  },

  async create(tour) {
    const item = {
      id: await nextId('tours'),
      title: tour.title,
      description: tour.description ?? '',
      location: tour.location,
      price: tour.price,
      durationHours: tour.durationHours,
      capacity: tour.capacity,
      imageUrl: tour.imageUrl,
      createdAt: now(),
    };
    await ddb.send(new PutCommand({ TableName: TABLES.tours, Item: item }));
    return toTour(item);
  },

  async update(id, changes) {
    const entries = Object.entries(changes).filter(([key, value]) => FIELDS.includes(key) && value !== undefined);
    if (entries.length === 0) return toursRepository.findById(id);
    // Los nombres van como #placeholders para no chocar con palabras reservadas de DynamoDB.
    const { Attributes } = await ddb.send(
      new UpdateCommand({
        TableName: TABLES.tours,
        Key: { id },
        UpdateExpression: 'SET ' + entries.map(([key]) => `#${key} = :${key}`).join(', '),
        ExpressionAttributeNames: Object.fromEntries(entries.map(([key]) => [`#${key}`, key])),
        ExpressionAttributeValues: Object.fromEntries(entries.map(([key, value]) => [`:${key}`, value])),
        ConditionExpression: 'attribute_exists(id)',
        ReturnValues: 'ALL_NEW',
      }),
    );
    return toTour(Attributes);
  },

  async delete(id) {
    await ddb.send(new DeleteCommand({ TableName: TABLES.tours, Key: { id } }));
    return true;
  },
};
