import { config } from './config.js';
import { createApp } from './app.js';
import { seedDatabase } from './db/seed.js';

await seedDatabase();

createApp().listen(config.port, () => {
  console.log(`API escuchando en http://localhost:${config.port}`);
});
