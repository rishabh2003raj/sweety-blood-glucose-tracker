import { Router } from 'express';

import {
  ApiError,
  SLOTS,
  todayIn,
  validateDate,
  validateReading,
  readingId
} from '../validation.js';

export const readingColumns =
  "id, to_char(reading_date, 'YYYY-MM-DD') AS date, slot, value";

export const slotOrder = `
  CASE slot
    WHEN 'morning' THEN 1
    WHEN 'after_breakfast' THEN 2
    WHEN 'after_lunch' THEN 3
    WHEN 'after_dinner' THEN 4
  END
`;

// Handle duplicate readings
function handleConflict(error, slot) {
  if (
    error.code === '23505' &&
    error.constraint === 'unique_user_date_slot'
  ) {
    const article = slot === 'morning' ? 'a' : 'an';

    throw new ApiError(
      409,
      `You already have ${article} ${SLOTS[slot]} reading for this date.`
    );
  }

  throw error;
}

export function readingRoutes(db, config) {
  const router = Router();

  // GET - View readings
  router.get('/', async (req, res) => {
    const today = todayIn(config.timeZone);

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > 1000000 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      throw new ApiError(
        400,
        'Page must be positive and limit must be between 1 and 100.'
      );
    }

    const args = [req.userId];

    let where = 'user_id = $1';

    if (req.query.date !== undefined) {
      args.push(
        validateDate(req.query.date, today)
      );

      where += ' AND reading_date = $2';
    }

    const { rows: totalRows } = await db.query(
      `SELECT count(*)::int AS total
       FROM readings
       WHERE ${where}`,
      args
    );

    const { rows } = await db.query(
      `SELECT ${readingColumns}
       FROM readings
       WHERE ${where}
       ORDER BY reading_date DESC, ${slotOrder}
       LIMIT $${args.length + 1}
       OFFSET $${args.length + 2}`,
      [
        ...args,
        limit,
        (page - 1) * limit
      ]
    );

    res.json({
      readings: rows,
      total: totalRows[0].total,
      page,
      limit
    });
  });

  // POST - Add a reading
  router.post('/', async (req, res) => {
    const { date, slot, value } =
      validateReading(
        req.body,
        todayIn(config.timeZone)
      );

    try {
      const { rows } = await db.query(
        `INSERT INTO readings
         (user_id, reading_date, slot, value)
         VALUES ($1, $2, $3, $4)
         RETURNING ${readingColumns}`,
        [req.userId, date, slot, value]
      );

      res.status(201).json(rows[0]);

    } catch (error) {
      handleConflict(error, slot);
    }
  });

  // PUT - Update an existing reading
  router.put('/:id', async (req, res) => {
    const id = readingId(req.params.id);

    const { date, slot, value } =
      validateReading(
        req.body,
        todayIn(config.timeZone)
      );

    try {
      const { rows } = await db.query(
        `UPDATE readings
         SET reading_date = $1,
             slot = $2,
             value = $3,
             updated_at = now()
         WHERE id = $4 AND user_id = $5
         RETURNING ${readingColumns}`,
        [date, slot, value, id, req.userId]
      );

      if (!rows[0]) {
        throw new ApiError(
          404,
          'Reading not found.'
        );
      }

      res.json(rows[0]);

    } catch (error) {
      handleConflict(error, slot);
    }
  });

  // DELETE - Remove a reading
  router.delete('/:id', async (req, res) => {
    const id = readingId(req.params.id);

    const result = await db.query(
      `DELETE FROM readings
       WHERE id = $1 AND user_id = $2`,
      [id, req.userId]
    );

    if (!result.rowCount) {
      throw new ApiError(
        404,
        'Reading not found.'
      );
    }

    res.status(204).end();
  });

  return router;
}