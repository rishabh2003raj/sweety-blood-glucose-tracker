import { getConfig } from './config.js';
import { createPool } from './db.js';
import { createApp } from './app.js';

const config = getConfig();

const db = createPool(config.databaseUrl);

try {
  await db.query('SELECT 1');

  const server = createApp(db, config).listen(
    config.port,
    () => {
      console.log(
        `Sweety API running at http://localhost:${config.port}/api`
      );
    }
  );

  const shutdown = () => {
    server.close(async () => {
      await db.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

} catch (error) {
  console.error(
    'Database connection failed:',
    error.message
  );

  await db.end();
  process.exitCode = 1;
}