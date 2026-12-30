import { Router } from 'express';

import {
  todayIn
} from '../validation.js';

import {
  reportRange,
  summarize
} from '../reports.js';

import {
  readingColumns,
  slotOrder
} from './readings.js';

export function reportRoutes(db, config) {
  const router = Router();

  router.get('/:type', async (req, res) => {
    const { type } = req.params;

    const { start, end } = reportRange(
      type,
      req.query.date,
      todayIn(config.timeZone)
    );

    const { rows } = await db.query(
      `SELECT ${readingColumns}
       FROM readings
       WHERE user_id = $1
       AND reading_date BETWEEN $2 AND $3
       ORDER BY reading_date, ${slotOrder}`,
      [
        req.userId,
        start,
        end
      ]
    );

    const statistics = summarize(rows);

    res.json({
      type,
      start,
      end,
      ...statistics,

      ...(type === 'daily'
        ? { readings: rows }
        : {})
    });
  });

  return router;
}