// Crea las tablas en DynamoDB Local (Docker). En AWS no se usa: ahí las crea template.yaml.
// Uso: DB_DRIVER=dynamodb DYNAMODB_ENDPOINT=http://localhost:8000 node src/scripts/create-local-tables.js
import { CreateTableCommand, ListTablesCommand } from '@aws-sdk/client-dynamodb';
import { config } from '../config.js';
import { ddb } from '../repositories/dynamodb/client.js';
import { TABLE_DEFINITIONS } from '../repositories/dynamodb/tables.js';

if (!config.dynamoEndpoint) {
  console.error('Este script es solo para DynamoDB Local: define DYNAMODB_ENDPOINT (por ejemplo http://localhost:8000).');
  process.exit(1);
}

const { TableNames = [] } = await ddb.send(new ListTablesCommand({}));
for (const definition of TABLE_DEFINITIONS) {
  if (TableNames.includes(definition.TableName)) {
    console.log(`Ya existe: ${definition.TableName}`);
    continue;
  }
  await ddb.send(new CreateTableCommand(definition));
  console.log(`Creada: ${definition.TableName}`);
}
