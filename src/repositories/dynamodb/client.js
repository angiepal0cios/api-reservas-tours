// Cliente de DynamoDB compartido por los repositorios.
// En AWS Lambda la región y los permisos vienen del entorno (rol IAM); localmente, de tu perfil de AWS CLI.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { config } from '../../config.js';

const baseClient = new DynamoDBClient({
  ...(config.dynamoEndpoint && { endpoint: config.dynamoEndpoint }),
});

// DocumentClient convierte objetos de JavaScript al formato de DynamoDB y viceversa.
export const ddb = DynamoDBDocumentClient.from(baseClient, {
  marshallOptions: { removeUndefinedValues: true },
});

const prefix = config.tablePrefix;
export const TABLES = {
  users: `${prefix}-users`,
  tours: `${prefix}-tours`,
  bookings: `${prefix}-bookings`,
  // Contadores para generar ids numéricos (DynamoDB no tiene AUTOINCREMENT).
  counters: `${prefix}-counters`,
  // Cupos ocupados por tour y fecha, para controlar la capacidad sin carreras.
  slots: `${prefix}-slots`,
};

export async function nextId(sequence) {
  const { Attributes } = await ddb.send(
    new UpdateCommand({
      TableName: TABLES.counters,
      Key: { name: sequence },
      UpdateExpression: 'ADD #value :one',
      ExpressionAttributeNames: { '#value': 'value' },
      ExpressionAttributeValues: { ':one': 1 },
      ReturnValues: 'UPDATED_NEW',
    }),
  );
  return Number(Attributes.value);
}

// Mismo formato de fecha que SQLite (AAAA-MM-DD HH:MM:SS, en UTC).
export function now() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

// Recorre todas las páginas de un Scan (DynamoDB devuelve como máximo 1 MB por llamada).
export async function scanAll(params) {
  const items = [];
  let ExclusiveStartKey;
  do {
    const page = await ddb.send(params.command({ ...params.input, ExclusiveStartKey }));
    items.push(...(page.Items ?? []));
    ExclusiveStartKey = page.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items;
}
