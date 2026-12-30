import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { createPool } from '../src/db.js';

if (!process.env.DATABASE_URL) {
  throw new Error('Set DATABASE_URL in server/.env.');
}

const db = createPool(process.env.DATABASE_URL);

try {
  const schema = await readFile(
    new URL('../db/schema.sql', import.meta.url),
    'utf8'
  );

  await db.query(schema);

  console.log('Database tables are ready.');
} finally {
  await db.end();
}