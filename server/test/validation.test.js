import test from 'node:test';
import assert from 'node:assert/strict';

import {
  validateReading,
  validateDate,
  validateCredentials,
  todayIn
} from '../src/validation.js';

import {
  reportRange,
  summarize
} from '../src/reports.js';

const today = '2026-10-15';

const valid = {
  date: today,
  slot: 'morning',
  value: 110
};

// Test 1: Valid readings
test('accepts valid readings and value boundaries', () => {
  for (const value of [40, 110, 600]) {
    assert.deepEqual(
      validateReading({ ...valid, value }, today),
      { ...valid, value }
    );
  }
});

// Test 2: Invalid glucose values
test('rejects missing, decimal and invalid glucose values', () => {
  for (const value of [undefined, null, '']) {
    assert.throws(
      () => validateReading(
        { ...valid, value },
        today
      ),
      /Please enter a glucose value/
    );
  }

  for (const value of [
    39,
    601,
    100.5,
    '123',
    NaN,
    true
  ]) {
    assert.throws(
      () => validateReading(
        { ...valid, value },
        today
      ),
      /whole number between 40 and 600/
    );
  }
});

// Test 3: Invalid dates and time slots
test('rejects future dates, invalid dates and invalid slots', () => {
  assert.throws(
    () => validateReading(
      { ...valid, date: '2026-10-16' },
      today
    ),
    /future/
  );

  assert.throws(
    () => validateReading(
      { ...valid, date: '2026-02-30' },
      today
    ),
    /valid date/
  );

  assert.throws(
    () => validateReading(
      { ...valid, slot: 'evening' },
      today
    ),
    /valid time slot/
  );

  assert.equal(
    validateDate('2024-02-29', today),
    '2024-02-29'
  );
});

// Test 4: Timezone
test('today respects configured timezone', () => {
  assert.equal(
    todayIn(
      'Asia/Kolkata',
      new Date('2026-10-14T20:00:00Z')
    ),
    today
  );
});

// Test 5: Credential validation
test('normalizes email and rejects short passwords', () => {
  const credentials = validateCredentials(
    {
      name: ' User ',
      email: ' A@EXAMPLE.COM ',
      password: 'password123'
    },
    true
  );

  assert.equal(
    credentials.email,
    'a@example.com'
  );

  assert.throws(
    () => validateCredentials({
      email: 'a@example.com',
      password: 'short'
    }),
    /Password/
  );
});

// Test 6: Report date ranges
test('calculates daily, MTD and previous monthly ranges', () => {
  assert.deepEqual(
    reportRange('daily', today, today),
    {
      start: today,
      end: today
    }
  );

  assert.deepEqual(
    reportRange('month-to-date', today, today),
    {
      start: '2026-10-01',
      end: '2026-10-15'
    }
  );

  assert.deepEqual(
    reportRange('monthly', today, today),
    {
      start: '2026-09-01',
      end: '2026-09-30'
    }
  );
});

// Test 7: Leap years and January rollover
test('previous month handles leap year and January rollover', () => {
  assert.deepEqual(
    reportRange(
      'monthly',
      '2024-03-01',
      today
    ),
    {
      start: '2024-02-01',
      end: '2024-02-29'
    }
  );

  assert.deepEqual(
    reportRange(
      'monthly',
      '2026-01-01',
      today
    ),
    {
      start: '2025-12-01',
      end: '2025-12-31'
    }
  );
});

// Test 8: Statistics and empty report
test('calculates report statistics and handles empty reports', () => {
  assert.deepEqual(
    summarize([
      { value: 100 },
      { value: 120 },
      { value: 123 }
    ]),
    {
      highest: 123,
      lowest: 100,
      average: 114.3,
      count: 3
    }
  );

  assert.deepEqual(
    summarize([]),
    {
      highest: null,
      lowest: null,
      average: null,
      count: 0
    }
  );
});