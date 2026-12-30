export const SLOTS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner'
};

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function todayIn(
  timeZone = 'Asia/Kolkata',
  now = new Date()
) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(now);

  const part = (type) =>
    parts.find((p) => p.type === type).value;

  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function validateDate(date, today) {
  if (
    typeof date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    throw new ApiError(
      400,
      'Please enter a valid date (YYYY-MM-DD).'
    );
  }

  const parsed = new Date(date + 'T00:00:00Z');

  if (
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date ||
    date.startsWith('0000')
  ) {
    throw new ApiError(400, 'Please enter a valid date.');
  }

  if (today && date > today) {
    throw new ApiError(
      400,
      'Date cannot be in the future.'
    );
  }

  return date;
}

export function validateReading(body, today) {
  const { date, slot, value } = body || {};

  if (value === undefined || value === null || value === '') {
    throw new ApiError(
      400,
      'Please enter a glucose value.'
    );
  }

  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 40 ||
    value > 600
  ) {
    throw new ApiError(
      400,
      'Value must be a whole number between 40 and 600 mg/dl.'
    );
  }

  if (
    typeof slot !== 'string' ||
    !Object.hasOwn(SLOTS, slot)
  ) {
    throw new ApiError(
      400,
      'Please select a valid time slot.'
    );
  }

  return {
    date: validateDate(date, today),
    slot,
    value
  };
}

export function validateCredentials(
  body,
  registering = false
) {
  const { name, email, password } = body || {};

  if (
    typeof email !== 'string' ||
    email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    throw new ApiError(
      400,
      'Please enter a valid email address.'
    );
  }

  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  ) {
    throw new ApiError(
      400,
      'Password must be at least 8 characters and at most 72 bytes.'
    );
  }

  if (
    registering &&
    (
      typeof name !== 'string' ||
      !name.trim() ||
      name.trim().length > 100
    )
  ) {
    throw new ApiError(
      400,
      'Please enter your name (maximum 100 characters).'
    );
  }

  return {
    name: typeof name === 'string'
      ? name.trim()
      : undefined,

    email: email.trim().toLowerCase(),
    password
  };
}

export function readingId(raw) {
  const id = Number(raw);

  if (
    !/^\d+$/.test(raw) ||
    !Number.isInteger(id) ||
    id < 1 ||
    id > 2147483647
  ) {
    throw new ApiError(400, 'Invalid reading ID.');
  }

  return id;
}