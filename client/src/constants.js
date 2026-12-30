export const SLOTS = [
  ['morning', 'Morning (fasting)'],
  ['after_breakfast', 'After breakfast'],
  ['after_lunch', 'After lunch'],
  ['after_dinner', 'After dinner']
];

export function localToday() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-');
}

export function displayDate(date) {
  if (!date) {
    return '';
  }

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(
    new Date(date + 'T00:00:00Z')
  );
}

export function formValidation(
  { date, slot, value },
  today
) {
  if (String(value).trim() === '') {
    return 'Please enter a glucose value.';
  }

  const number = Number(value);

  if (
    !Number.isInteger(number) ||
    number < 40 ||
    number > 600
  ) {
    return 'Value must be a whole number between 40 and 600 mg/dl.';
  }

  if (!date) {
    return 'Please enter a date.';
  }

  if (date > today) {
    return 'Date cannot be in the future.';
  }

  if (
    !SLOTS.some(([key]) => key === slot)
  ) {
    return 'Please select a valid time slot.';
  }

  return '';
}