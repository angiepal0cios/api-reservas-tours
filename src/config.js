// Configuración central: todo lo que cambia entre entornos viene de variables de entorno.
function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name} (revisa tu archivo .env)`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '2h',
  dbFile: process.env.DB_FILE ?? 'data/reservas.db',
  admin: {
    email: process.env.ADMIN_EMAIL?.toLowerCase(),
    password: process.env.ADMIN_PASSWORD,
  },
};
