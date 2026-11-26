// Carga el usuario admin y los tours de ejemplo en la base configurada (SQLite o DynamoDB).
// Uso con AWS: node --env-file=.env.aws src/scripts/seed.js
import { config } from '../config.js';
import { seedDatabase } from '../db/seed.js';

console.log(`Cargando datos iniciales en ${config.dbDriver}…`);
await seedDatabase();
console.log('Listo.');
