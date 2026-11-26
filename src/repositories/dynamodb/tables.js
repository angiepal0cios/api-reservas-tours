// Definición de las tablas de DynamoDB. La usa el script que crea las tablas en DynamoDB Local.
// En AWS, las mismas tablas se crean desde template.yaml (si cambias una, cambia la otra).
import { TABLES } from './client.js';

const N = (name) => ({ AttributeName: name, AttributeType: 'N' });
const S = (name) => ({ AttributeName: name, AttributeType: 'S' });
const key = (name) => [{ AttributeName: name, KeyType: 'HASH' }];
const BILLING = { BillingMode: 'PAY_PER_REQUEST' };

export const TABLE_DEFINITIONS = [
  {
    TableName: TABLES.users,
    AttributeDefinitions: [N('id'), S('email')],
    KeySchema: key('id'),
    GlobalSecondaryIndexes: [{ IndexName: 'email-index', KeySchema: key('email'), Projection: { ProjectionType: 'ALL' } }],
    ...BILLING,
  },
  { TableName: TABLES.tours, AttributeDefinitions: [N('id')], KeySchema: key('id'), ...BILLING },
  {
    TableName: TABLES.bookings,
    AttributeDefinitions: [N('id'), N('userId'), N('tourId'), S('tourDate')],
    KeySchema: key('id'),
    GlobalSecondaryIndexes: [
      {
        IndexName: 'user-index',
        KeySchema: [
          { AttributeName: 'userId', KeyType: 'HASH' },
          { AttributeName: 'tourDate', KeyType: 'RANGE' },
        ],
        Projection: { ProjectionType: 'ALL' },
      },
      { IndexName: 'tour-index', KeySchema: key('tourId'), Projection: { ProjectionType: 'KEYS_ONLY' } },
    ],
    ...BILLING,
  },
  { TableName: TABLES.counters, AttributeDefinitions: [S('name')], KeySchema: key('name'), ...BILLING },
  { TableName: TABLES.slots, AttributeDefinitions: [S('slot')], KeySchema: key('slot'), ...BILLING },
];
