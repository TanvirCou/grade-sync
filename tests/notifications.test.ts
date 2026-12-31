import { GET } from '@/app/api/cron/notifications/route';
import {
  createAttendance,
  deleteAttendance,
  updateAttendance,
} from '@/lib/actions/attendance.actions';
import {
  createResult,
  deleteResult,
  updateResult,
} from '@/lib/actions/result.action';
import { sendAgain, sendDue } from '@/lib/notifications';
import { encryptSecret } from '@/lib/secrets';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { idForm, initialState, prismaMock, signIn } from './mocks';

const background = vi.hoisted(() => [] as Promise<unknown>[]);
vi.mock('@vercel/functions', () => ({
  waitUntil: (work: Promise<unknown>) => background.push(work),
}));
const finish = async () => {
  while (background.length) await background.shift();
};

const fetchMock = vi.fn();
const mark = {
  date: new Date('2026-12-31T00:00:00Z'),
  attendanceStatus: 'ABSENT' as const,
  lessonId: 1,
  studentId: 's1',
};
const waiting = {
  id: 5,
  attempts: 0,
  dedupeKey: 'absence:s1:2026-12-31',
  email: 'parent@mail.test',
  subject: 'Subject',
  body: 'Body',
};

beforeEach(() => {
  vi.useFakeTimers({
    now: new Date('2026-12-31T06:00:00Z'),
    toFake: ['Date'],
  });
  vi.stubEnv('SETTINGS_SECRET', 'test-secret');
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => Response.json({ id: 'mail' }));
  signIn('admin');
  prismaMock.setting.findUnique.mockResolvedValue({
    emailKey: encryptSecret('re_test_key'),
    emailFrom: 'school@example.com',
    notifyAbsences: true,
    notifyResults: true,
  });
  prismaMock.student.findUnique.mockResolvedValue({
    name: 'Rafi\nBcc: x',
    parent: { name: 'Karim', email: 'parent@mail.test' },
  });
  prismaMock.student.findFirst.mockResolvedValue({ id: 's1' });
  prismaMock.notification.findMany.mockResolvedValue([]);
  prismaMock.notification.updateMany.mockResolvedValue({ count: 1 });
  prismaMock.result.create.mockResolvedValue({ id: 9 });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('queueing', () => {
  it('queues one email a day for an absent child', async () => {
    await createAttendance(initialState, mark);
    await finish();
    const { data, skipDuplicates } =
      prismaMock.notification.createMany.mock.calls[0][0];
    expect(skipDuplicates).toBe(true);
    expect(data[0]).toMatchObject({
      dedupeKey: 'absence:s1:2026-12-31',
      email: 'parent@mail.test',
      subject: 'Rafi Bcc: x was marked absent on 31 Dec 2026',
    });
  });

  it.each([
    ['present', { ...mark, attendanceStatus: 'PRESENT' as const }],
    ['an old register', { ...mark, date: new Date('2026-12-01T00:00:00Z') }],
  ])('sends nothing for %s', async (_, input) => {
    await createAttendance(initialState, input);
    await finish();
    expect(prismaMock.notification.createMany).not.toHaveBeenCalled();
  });

  it('sends nothing while emails are turned off', async () => {
    prismaMock.setting.findUnique.mockResolvedValue(null);
    await createAttendance(initialState, mark);
    await finish();
    expect(prismaMock.notification.createMany).not.toHaveBeenCalled();
  });

  it('drops a waiting email when the mark is corrected', async () => {
    prismaMock.attendance.count.mockResolvedValue(0);
    prismaMock.attendance.findUniqueOrThrow.mockResolvedValue({
      ...mark,
      present: false,
    });
    await updateAttendance(initialState, {
      ...mark,
      id: 1,
      attendanceStatus: 'PRESENT',
    });
    await finish();
    expect(prismaMock.notification.deleteMany).toHaveBeenCalledWith({
      where: { dedupeKey: 'absence:s1:2026-12-31', status: { not: 'SENT' } },
    });
  });

  it('queues an email for a new result', async () => {
    prismaMock.exam.findFirst.mockResolvedValue({ id: 1 });
    prismaMock.result.findUnique.mockResolvedValue({
      score: 81,
      studentId: 's1',
      exam: { title: 'Midterm', lesson: { subject: { name: 'Physics' } } },
      assignment: null,
    });
    await createResult(initialState, {
      score: 81,
      resultType: 'EXAM',
      examId: 1,
      assignmentId: null,
      studentId: 's1',
    });
    await finish();
    const { data } = prismaMock.notification.createMany.mock.calls[0][0];
    expect(data[0].dedupeKey).toBe('result:9');
    expect(data[0].body).toContain('81 out of 100 in Physics, Midterm');
  });

  it('takes the news back when an absence is deleted', async () => {
    prismaMock.attendance.count.mockResolvedValue(0);
    prismaMock.attendance.delete.mockResolvedValue({ ...mark, present: false });
    await deleteAttendance(initialState, idForm(1));
    await finish();
    expect(prismaMock.notification.deleteMany).toHaveBeenCalled();
    expect(prismaMock.notification.createMany).not.toHaveBeenCalled();
  });

  it.each([
    ['rewrites a waiting result email', 1, 1],
    ['sends no second email about a result', 0, 0],
  ])('%s when the mark is corrected', async (_, waiting, queued) => {
    const row = {
      score: 60,
      studentId: 's1',
      examId: 1,
      assignmentId: null,
      exam: { title: 'Midterm', lesson: { subject: { name: 'Physics' } } },
    };
    prismaMock.exam.findFirst.mockResolvedValue({ id: 1 });
    prismaMock.result.findUniqueOrThrow.mockResolvedValue(row);
    prismaMock.result.findUnique.mockResolvedValue(row);
    prismaMock.notification.deleteMany.mockResolvedValue({ count: waiting });
    await updateResult(initialState, { ...row, id: 9, resultType: 'EXAM' });
    await finish();
    expect(prismaMock.notification.createMany).toHaveBeenCalledTimes(queued);
  });

  it('drops the waiting email of a deleted result', async () => {
    await deleteResult(initialState, idForm(9));
    await finish();
    expect(prismaMock.notification.deleteMany).toHaveBeenCalledWith({
      where: { dedupeKey: 'result:9', status: { not: 'SENT' } },
    });
  });

  it('keeps the register saved when the queue fails', async () => {
    prismaMock.notification.createMany.mockRejectedValue(new Error('db'));
    const state = await createAttendance(initialState, mark);
    await finish();
    expect(state.success).toBe(true);
  });
});

describe('sending', () => {
  beforeEach(() =>
    prismaMock.notification.findMany.mockResolvedValue([waiting])
  );
  const saved = () => prismaMock.notification.update.mock.calls[0][0].data;

  it('sends once and logs it', async () => {
    expect(await sendDue()).toEqual({ tried: 1, sent: 1 });
    const [url, { headers }] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(headers['Idempotency-Key']).toContain(waiting.dedupeKey);
    expect(saved().status).toBe('SENT');
  });

  it('leaves an email alone that another run has claimed', async () => {
    prismaMock.notification.updateMany.mockResolvedValue({ count: 0 });
    expect(await sendDue()).toEqual({ tried: 1, sent: 0 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['tries again later when the service is down', 503, 0, 'PENDING'],
    ['tries again later when it is too busy', 429, 0, 'PENDING'],
    ['gives up after five tries', 503, 4, 'FAILED'],
    ['gives up at once when the key is refused', 401, 0, 'FAILED'],
  ])('%s', async (_, status, attempts, expected) => {
    prismaMock.notification.findMany.mockResolvedValue([
      { ...waiting, attempts },
    ]);
    fetchMock.mockResolvedValue(new Response('', { status }));
    expect(await sendDue()).toEqual({ tried: 1, sent: 0 });
    expect(saved().status).toBe(expected);
  });

  it('sends a failed email again to the current address', async () => {
    prismaMock.notification.findUnique.mockResolvedValue({
      status: 'FAILED',
      student: { parent: { email: 'new@mail.test' } },
    });
    await sendAgain(5);
    expect(saved()).toMatchObject({
      email: 'new@mail.test',
      status: 'PENDING',
      attempts: 0,
    });
  });
});

describe('the daily job', () => {
  const call = (header?: string) =>
    GET(
      new NextRequest('http://localhost/api/cron/notifications', {
        headers: header ? { authorization: header } : {},
      })
    );

  it('goes on after a batch in which nothing could be sent', async () => {
    vi.stubEnv('CRON_SECRET', 'cron-secret');
    prismaMock.notification.findMany
      .mockResolvedValueOnce([waiting])
      .mockResolvedValueOnce([{ ...waiting, id: 6 }]);
    fetchMock.mockResolvedValueOnce(new Response('', { status: 422 }));
    const response = await call('Bearer cron-secret');
    expect(await response.json()).toEqual({ sent: 1 });
  });

  it('runs only with the right secret', async () => {
    expect((await call('Bearer undefined')).status).toBe(401);
    vi.stubEnv('CRON_SECRET', 'cron-secret');
    expect((await call()).status).toBe(401);
    expect((await call('Bearer wrong-secret')).status).toBe(401);
    expect((await call('Bearer cron-secret')).status).toBe(200);
  });
});
