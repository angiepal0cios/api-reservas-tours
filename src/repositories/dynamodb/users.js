import { GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { ddb, TABLES, nextId, now } from './client.js';

function toUser(item, { withHash = false } = {}) {
  if (!item) return undefined;
  return {
    id: item.id,
    name: item.name,
    email: item.email,
    role: item.role,
    createdAt: item.createdAt,
    ...(withHash && { passwordHash: item.passwordHash }),
  };
}

export const usersRepository = {
  // Busca por correo usando el índice secundario "email-index".
  async findByEmail(email) {
    const { Items } = await ddb.send(
      new QueryCommand({
        TableName: TABLES.users,
        IndexName: 'email-index',
        KeyConditionExpression: 'email = :email',
        ExpressionAttributeValues: { ':email': email },
        Limit: 1,
      }),
    );
    return toUser(Items?.[0], { withHash: true });
  },

  async findById(id) {
    const { Item } = await ddb.send(new GetCommand({ TableName: TABLES.users, Key: { id } }));
    return toUser(Item);
  },

  async create({ name, email, passwordHash, role = 'customer' }) {
    const item = { id: await nextId('users'), name, email, passwordHash, role, createdAt: now() };
    await ddb.send(
      new PutCommand({
        TableName: TABLES.users,
        Item: item,
        ConditionExpression: 'attribute_not_exists(id)',
      }),
    );
    return toUser(item);
  },
};
