import 'dotenv/config';
import bcrypt from 'bcrypt';

import {
  createPool
} from '../src/db.js';

import {
  todayIn
} from '../src/validation.js';

if (!process.env.DATABASE_URL) {
  throw new Error(
    'Set DATABASE_URL in server/.env.'
  );
}

const db = createPool(
  process.env.DATABASE_URL
);

// Local demo credentials
const email = 'demo@sweety.test';
const password = 'Demo1234!';

try {
  // Hash the demo password
  const hash = await bcrypt.hash(password, 12);

  // Create or update demo user
  const { rows } = await db.query(
    `INSERT INTO users
     (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email)
     DO UPDATE SET
       name = EXCLUDED.name,
       password_hash = EXCLUDED.password_hash
     RETURNING id`,
    [
      'Demo Patient',
      email,
      hash
    ]
  );

  // Today's date
  const today = todayIn(
    process.env.APP_TIME_ZONE || 'Asia/Kolkata'
  );

  // Last day of the previous month
  const endOfPreviousMonth = new Date(
    today + 'T00:00:00Z'
  );

  endOfPreviousMonth.setUTCDate(0);

  // Sample dates
  const days = new Set([
    today,
    today.slice(0, 8) + '01',
    endOfPreviousMonth
      .toISOString()
      .slice(0, 10)
  ]);

  const slots = [
    'morning',
    'after_breakfast',
    'after_lunch',
    'after_dinner'
  ];

  // Insert sample glucose readings
  for (
    const [index, date] of [...days].entries()
  ) {
    for (
      const [i, slot] of slots.entries()
    ) {
      await db.query(
        `INSERT INTO readings
         (user_id, reading_date, slot, value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, slot)
         DO NOTHING`,
        [
          rows[0].id,
          date,
          slot,
          95 + i * 16 + index * 4
        ]
      );
    }
  }

  console.log(
    `Demo login: ${email} / ${password}`
  );

  console.log(
    'Sample readings are available for today, month start, and last month.'
  );

} finally {
  await db.end();
}