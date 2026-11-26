// Configuración central: todo lo que cambia entre entornos viene de variables de entorno.
function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name} (revisa tu archivo .env)`);
  return value;
}

const dbDriver = process.env.DB_DRIVER ?? 'sqlite';
if (!['sqlite', 'dynamodb'].includes(dbDriver)) {
  throw new Error(`DB_DRIVER debe ser "sqlite" o "dynamodb" (llegó "${dbDriver}")`);
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '2h',

  // Base de datos: "sqlite" en tu computadora, "dynamodb" en AWS.
  dbDriver,
  dbFile: process.env.DB_FILE ?? 'data/reservas.db',
  tablePrefix: process.env.TABLE_PREFIX ?? 'reservas-tours',
  // Solo para DynamoDB Local (Docker). En AWS se deja vacío.
  dynamoEndpoint: process.env.DYNAMODB_ENDPOINT || undefined,

  admin: {
    email: process.env.ADMIN_EMAIL?.toLowerCase(),
    password: process.env.ADMIN_PASSWORD,
  },
};
