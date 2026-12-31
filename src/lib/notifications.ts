import { waitUntil } from '@vercel/functions';
import { getSettings } from './ai';
import { ActionError } from './errors';
import { prisma } from './prisma';
import { reportError } from './report-error';
import { addDays, dayKey, formatDay, schoolToday } from './school-days';
import { decryptSecret } from './secrets';

// Emails to parents are saved first and sent afterwards, so a slow or broken
// mail service never blocks a teacher. What fails is tried again by the next
// save, and by the daily job in /api/cron/notifications.

export const MAX_ATTEMPTS = 5;
const FIRST_RETRY = 10 * 60 * 1000;
/** Correcting old registers should not send old news. */
const NEWS_DAYS = 3;
const BATCH = 20;

const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim();

const absenceKey = (studentId: string, day: string) =>
  `absence:${studentId}:${day}`;

type News = {
  kind: 'ABSENCE' | 'RESULT';
  dedupeKey: string;
  studentId: string;
  subject: (name: string) => string;
  body: (name: string) => string;
};

const queue = async (news: News) => {
  const student = await prisma.student.findUnique({
    where: { id: news.studentId },
    select: { name: true, parent: { select: { name: true, email: true } } },
  });
  if (!student) return;

  const name = oneLine(student.name);
  const { email } = student.parent;
  await prisma.notification.createMany({
    data: [
      {
        kind: news.kind,
        dedupeKey: news.dedupeKey,
        studentId: news.studentId,
        email,
        subject: news.subject(name),
        body: `Hello ${oneLine(student.parent.name)},\n\n${news.body(name)}\n\nSign in to GradeSync to see more.\n`,
        ...(!email && {
          status: 'FAILED' as const,
          lastError: 'This parent has no email address.',
        }),
      },
    ],
    skipDuplicates: true,
  });
};

// The register or mark is already saved, so a problem here is only reported.
const inBackground = (work: () => Promise<unknown>) =>
  waitUntil(work().catch(reportError));

type Register = { studentId: string; date: Date; present: boolean };

/** Works through the marks in order; `present` also takes an email back. */
export const announceAttendance = (...records: Register[]) =>
  inBackground(async () => {
    const settings = await getSettings();
    if (!settings?.notifyAbsences) return;
    for (const record of records) await announceMark(record);
    if (records.some((record) => !record.present)) await sendDue();
  });

const announceMark = async (record: Register) => {
  const day = dayKey(record.date);
  const today = schoolToday();
  if (day > today || day < addDays(today, -NEWS_DAYS)) return;
  const { studentId } = record;

  if (record.present) {
    // A corrected mistake: drop the email if it has not gone out yet.
    const stillAbsent = await prisma.attendance.count({
      where: {
        studentId,
        present: false,
        date: {
          gte: new Date(`${day}T00:00:00.000Z`),
          lt: new Date(`${addDays(day, 1)}T00:00:00.000Z`),
        },
      },
    });
    if (stillAbsent === 0) {
      await prisma.notification.deleteMany({
        where: {
          dedupeKey: absenceKey(studentId, day),
          status: { not: 'SENT' },
        },
      });
    }
    return;
  }

  await queue({
    kind: 'ABSENCE',
    dedupeKey: absenceKey(studentId, day),
    studentId,
    subject: (name) => `${name} was marked absent on ${formatDay(day)}`,
    body: (name) =>
      `${name} was marked absent from a lesson on ${formatDay(day)}. If you did not expect this, please contact the school.`,
  });
};

export const announceResult = (resultId: number) =>
  inBackground(async () => {
    const settings = await getSettings();
    if (!settings?.notifyResults) return;

    const lesson = { select: { subject: { select: { name: true } } } };
    const result = await prisma.result.findUnique({
      where: { id: resultId },
      select: {
        score: true,
        studentId: true,
        exam: { select: { title: true, lesson } },
        assignment: { select: { title: true, lesson } },
      },
    });
    const source = result?.exam ?? result?.assignment;
    if (!result || !source) return;

    const subject = oneLine(source.lesson.subject.name);
    await queue({
      kind: 'RESULT',
      dedupeKey: `result:${resultId}`,
      studentId: result.studentId,
      subject: (name) => `New ${subject} result for ${name}`,
      body: (name) =>
        `${name} got ${result.score} out of 100 in ${subject}, ${oneLine(source.title)}.`,
    });
    await sendDue();
  });

const waitingResult = (resultId: number) => ({
  where: { dedupeKey: `result:${resultId}`, status: { not: 'SENT' as const } },
});

export const dropResult = (resultId: number) =>
  inBackground(() => prisma.notification.deleteMany(waitingResult(resultId)));

/** An email that has not gone out yet is written again with the new mark. */
export const correctResult = (resultId: number) =>
  inBackground(async () => {
    const { count } = await prisma.notification.deleteMany(
      waitingResult(resultId)
    );
    if (count > 0) announceResult(resultId);
  });

type Outcome = { sent: true } | { sent: false; error: string; final: boolean };

const sendEmail = async (
  key: string,
  from: string,
  email: { dedupeKey: string; to: string; subject: string; body: string }
): Promise<Outcome> => {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        // If an answer got lost, a second try does not send a second email.
        'Idempotency-Key': `${email.dedupeKey}:${email.to}`,
      },
      body: JSON.stringify({
        from: `GradeSync <${from}>`,
        to: [email.to],
        subject: email.subject,
        text: email.body,
      }),
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
      redirect: 'error',
    });
    if (response.ok) return { sent: true };
    return {
      sent: false,
      error: `The email service answered with error ${response.status}.`,
      // Trying the same thing again does not help a refused key or address.
      final: response.status < 500 && ![409, 429].includes(response.status),
    };
  } catch {
    return {
      sent: false,
      error: 'The email service did not answer.',
      final: false,
    };
  }
};

/** Sends one batch of what is due. */
export const sendDue = async () => {
  const settings = await getSettings();
  if (!settings?.emailKey || !settings.emailFrom) return { tried: 0, sent: 0 };
  const key = decryptSecret(settings.emailKey);

  const due = await prisma.notification.findMany({
    where: { status: 'PENDING', nextTryAt: { lte: new Date() } },
    orderBy: { id: 'asc' },
    take: BATCH,
  });

  let sent = 0;
  for (const item of due) {
    const attempts = item.attempts + 1;
    // Claim it first, so two runs at the same time cannot both send it.
    const claimed = await prisma.notification.updateMany({
      where: { id: item.id, status: 'PENDING', attempts: item.attempts },
      data: {
        attempts,
        nextTryAt: new Date(Date.now() + FIRST_RETRY * 2 ** item.attempts),
      },
    });
    if (claimed.count === 0 || !item.email) continue;

    const outcome = await sendEmail(key, settings.emailFrom, {
      dedupeKey: item.dedupeKey,
      to: item.email,
      subject: item.subject,
      body: item.body,
    });
    if (outcome.sent) sent += 1;
    await prisma.notification.update({
      where: { id: item.id },
      data: outcome.sent
        ? { status: 'SENT', sentAt: new Date(), lastError: null }
        : {
            lastError: outcome.error,
            status:
              outcome.final || attempts >= MAX_ATTEMPTS ? 'FAILED' : 'PENDING',
          },
    });
  }
  return { tried: due.length, sent };
};

/** Puts a failed email back in the queue, with the parent's current address. */
export const sendAgain = async (id: number) => {
  const item = await prisma.notification.findUnique({
    where: { id },
    select: {
      status: true,
      student: { select: { parent: { select: { email: true } } } },
    },
  });
  if (item?.status !== 'FAILED') {
    throw new ActionError('This email is not waiting to be sent again.');
  }
  const { email } = item.student.parent;
  if (!email) throw new ActionError('This parent has no email address.');

  await prisma.notification.update({
    where: { id },
    data: {
      email,
      status: 'PENDING',
      attempts: 0,
      nextTryAt: new Date(),
      lastError: null,
    },
  });
  await sendDue();
};
