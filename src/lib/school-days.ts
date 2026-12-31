// The server may run in another time zone than the school. Attendance dates
// are saved as midnight UTC, so a school day is handled as "2026-12-31".

export const TIME_ZONE = process.env.SCHOOL_TIME_ZONE || 'Asia/Dhaka';
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

export const schoolToday = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now);

export const dayKey = (date: Date) => date.toISOString().slice(0, 10);

const toDate = (key: string) => new Date(`${key}T00:00:00.000Z`);

export const addDays = (key: string, days: number) =>
  dayKey(new Date(toDate(key).getTime() + days * DAY));

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Minutes since midnight on the school's clock. */
export const schoolMinutes = (date: Date) => {
  const [hours, minutes] = clock.format(date).split(':').map(Number);
  return hours * 60 + minutes;
};

const zoneOffset = (date: Date) => {
  const wall =
    toDate(schoolToday(date)).getTime() + schoolMinutes(date) * MINUTE;
  return wall - Math.floor(date.getTime() / MINUTE) * MINUTE;
};

/** The moment the school's clock shows this time on this day. */
export const atSchoolTime = (day: string, minutes = 0) => {
  const wall = toDate(day).getTime() + minutes * MINUTE;
  const guess = new Date(wall - zoneOffset(new Date(wall)));
  return new Date(wall - zoneOffset(guess));
};

/** Monday of the week a day is in. */
export const mondayOf = (day: string) =>
  addDays(day, -((toDate(day).getUTCDay() + 6) % 7));

export const formatDay = (key: string) =>
  toDate(key).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const PERIODS = [
  'today',
  'yesterday',
  'this_week',
  'last_week',
  'last_14_days',
  'last_30_days',
  'this_month',
  'this_year',
] as const;
export type Period = (typeof PERIODS)[number];

export const periodLabel = (period: Period) => period.replaceAll('_', ' ');

const firstAndLastDay = (period: Period, today: string): [string, string] => {
  const monday = mondayOf(today);
  switch (period) {
    case 'today':
      return [today, today];
    case 'yesterday':
      return [addDays(today, -1), addDays(today, -1)];
    case 'this_week':
      return [monday, today];
    case 'last_week':
      return [addDays(monday, -7), addDays(monday, -1)];
    case 'last_14_days':
      return [addDays(today, -13), today];
    case 'last_30_days':
      return [addDays(today, -29), today];
    case 'this_month':
      return [`${today.slice(0, 8)}01`, today];
    case 'this_year':
      return [`${today.slice(0, 5)}01-01`, today];
  }
};

/** A date filter covering every day of the period. */
export const periodRange = (period: Period, today = schoolToday()) => {
  const [first, last] = firstAndLastDay(period, today);
  return { gte: toDate(first), lt: toDate(addDays(last, 1)) };
};

type Mark = { date: Date; present: boolean };

// Attendance is taken per lesson. A day counts as absent when the student was
// marked at least once and was not present in any lesson.
export const absentDays = (marks: Mark[]) => {
  const days = new Map<string, boolean>();
  for (const { date, present } of marks) {
    const key = dayKey(date);
    days.set(key, (days.get(key) ?? false) || present);
  }
  return Array.from(days)
    .filter(([, present]) => !present)
    .map(([key]) => key)
    .sort();
};
