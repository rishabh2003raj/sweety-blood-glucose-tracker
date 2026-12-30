import {
  ApiError,
  validateDate
} from './validation.js';

// Convert JavaScript date to YYYY-MM-DD
const iso = (date) =>
  date.toISOString().slice(0, 10);

// Calculate date range for each report
export function reportRange(
  type,
  selectedDate,
  today
) {
  validateDate(selectedDate, today);

  const date = new Date(
    selectedDate + 'T00:00:00Z'
  );

  const start = new Date(date);

  start.setUTCDate(1);

  // Daily report
  if (type === 'daily') {
    return {
      start: selectedDate,
      end: selectedDate
    };
  }

  // Month-to-date report
  if (type === 'month-to-date') {
    return {
      start: iso(start),
      end: selectedDate
    };
  }

  // Previous monthly report
  if (type === 'monthly') {
    const end = new Date(start);

    end.setUTCDate(0);

    start.setUTCMonth(
      start.getUTCMonth() - 1
    );

    if (start.getUTCFullYear() < 1) {
      throw new ApiError(
        400,
        'Previous month is outside the supported date range.'
      );
    }

    return {
      start: iso(start),
      end: iso(end)
    };
  }

  throw new ApiError(
    400,
    'Invalid report type.'
  );
}

// Calculate highest, lowest, average and count
export function summarize(readings) {
  if (!readings.length) {
    return {
      highest: null,
      lowest: null,
      average: null,
      count: 0
    };
  }

  let highest = -Infinity;
  let lowest = Infinity;
  let sum = 0;

  for (const { value } of readings) {
    highest = Math.max(highest, value);
    lowest = Math.min(lowest, value);
    sum += value;
  }

  return {
    highest,
    lowest,
    average:
      Math.round((sum * 10) / readings.length) / 10,
    count: readings.length
  };
}