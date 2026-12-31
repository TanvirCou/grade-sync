import { readdirSync, readFileSync } from 'node:fs';
import {
  createAttendance,
  deleteAttendance,
  updateAttendance,
} from '@/lib/actions/attendance.actions';
import { deleteAssignment } from '@/lib/actions/assignment.actions';
import { deleteClass } from '@/lib/actions/class.actions';
import { deleteExam } from '@/lib/actions/exam.actions';
import { createResult, updateResult } from '@/lib/actions/result.action';
import { updateStudent } from '@/lib/actions/student.actions';
import { deleteSubject } from '@/lib/actions/subject.actions';
import { idFrom, pageFrom } from '@/lib/list-params';
import { getWeekLessons } from '@/lib/schedule';
import { lessonSchema } from '@/lib/schemas';
import { atSchoolTime, schoolMinutes } from '@/lib/school-days';
import { formatDate, formatTime } from '@/lib/utils';
import { Prisma } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { idForm, initialState, prismaMock, signIn } from './mocks';

const mark = {
  date: new Date('2026-12-31T00:00:00Z'),
  attendanceStatus: 'PRESENT' as const,
  lessonId: 1,
  studentId: 's1',
};
const score = {
  score: 80,
  resultType: 'EXAM' as const,
  examId: 3,
  assignmentId: null,
  studentId: 's1',
};

beforeEach(() => {
  signIn('admin');
  prismaMock.student.findFirst.mockResolvedValue({ id: 's1' });
  prismaMock.exam.findFirst.mockResolvedValue({ id: 3 });
  prismaMock.result.create.mockResolvedValue({ id: 9 });
});
afterEach(() => vi.useRealTimers());

describe('attendance and results', () => {
  it('refuse a student of another class', async () => {
    prismaMock.student.findFirst.mockResolvedValue(null);
    const states = [
      await createAttendance(initialState, mark),
      await createResult(initialState, score),
    ];
    states.forEach((s) => expect(s.message).toMatch(/not in the class/));
    expect(prismaMock.attendance.create).not.toHaveBeenCalled();
    expect(prismaMock.result.create).not.toHaveBeenCalled();
  });

  it('refuse a second record for the same thing', async () => {
    prismaMock.attendance.findFirst.mockResolvedValue({ id: 7 });
    prismaMock.result.findFirst.mockResolvedValue({ id: 7 });
    const states = [
      await createAttendance(initialState, mark),
      await createResult(initialState, score),
    ];
    states.forEach((s) => expect(s.message).toMatch(/already/));
    expect(prismaMock.attendance.create).not.toHaveBeenCalled();
    expect(prismaMock.result.create).not.toHaveBeenCalled();
  });

  it('can still be edited after the student changed class', async () => {
    prismaMock.student.findFirst.mockResolvedValue(null);
    prismaMock.attendance.findUniqueOrThrow.mockResolvedValue({
      ...mark,
      present: false,
    });
    prismaMock.result.findUniqueOrThrow.mockResolvedValue(score);
    const states = [
      await updateAttendance(initialState, { ...mark, id: 1 }),
      await updateResult(initialState, { ...score, id: 1 }),
    ];
    states.forEach((s) => expect(s.success).toBe(true));
    // The record being edited is not its own duplicate.
    expect(prismaMock.attendance.findFirst.mock.calls[0][0].where.id).toEqual({
      not: 1,
    });
  });

  it('can be deleted', async () => {
    prismaMock.attendance.delete.mockResolvedValue({ ...mark, present: false });
    expect((await deleteAttendance(initialState, idForm(1))).success).toBe(
      true
    );
  });
});

describe('deleting', () => {
  it('keeps an exam or assignment that has results', async () => {
    prismaMock.result.count.mockResolvedValue(2);
    const states = [
      await deleteExam(initialState, idForm(1)),
      await deleteAssignment(initialState, idForm(1)),
    ];
    states.forEach((s) => expect(s.message).toMatch(/has results/));
    expect(prismaMock.exam.delete).not.toHaveBeenCalled();
    expect(prismaMock.assignment.delete).not.toHaveBeenCalled();
  });

  it('does not turn class news into school news', async () => {
    prismaMock.event.count.mockResolvedValue(0);
    prismaMock.announcement.count.mockResolvedValue(1);
    const state = await deleteClass(initialState, idForm(1));
    expect(state.message).toMatch(/events or announcements/);
    expect(prismaMock.class.delete).not.toHaveBeenCalled();
  });
});

it.each([
  new Prisma.PrismaClientKnownRequestError('x', {
    code: 'P2003',
    clientVersion: '6',
  }),
  new Prisma.PrismaClientUnknownRequestError(
    'PostgresError { code: "23001" }',
    {
      clientVersion: '6',
    }
  ),
])('says why a record in use stays, on every PostgreSQL', async (err) => {
  prismaMock.subject.delete.mockRejectedValue(err);
  const state = await deleteSubject(initialState, idForm(1));
  expect(state.message).toMatch(/still depend/);
});

describe('moving a student', () => {
  const student = {
    id: 's1',
    username: 'student',
    name: 'A',
    surname: 'B',
    email: null,
    phone: null,
    address: 'X',
    bloodType: 'A+',
    birthday: new Date('2015-01-01'),
    sex: 'MALE' as const,
    gradeId: 2,
    classId: 2,
    parentId: 'p1',
  };
  it.each([
    ['a full class', { gradeId: 2, count: 20 }, /already full/],
    ['a class of another grade', { gradeId: 5, count: 1 }, /another grade/],
  ])('refuses %s', async (_, { gradeId, count }, message) => {
    prismaMock.student.findUniqueOrThrow.mockResolvedValue({
      classId: 1,
      gradeId: 1,
    });
    prismaMock.class.findUnique.mockResolvedValue({
      name: '2A',
      capacity: 20,
      gradeId,
      _count: { students: count },
    });
    const state = await updateStudent(initialState, student);
    expect(state.message).toMatch(message);
    expect(prismaMock.student.update).not.toHaveBeenCalled();
  });
});

describe('times', () => {
  const lesson = {
    id: 1,
    subject: { name: 'Art' },
    class: { name: '1A' },
    teacher: { name: 'T', surname: 'A' },
    // 08:00 to 09:00 in Dhaka, on a Wednesday.
    startTime: new Date('2025-03-05T02:00:00Z'),
    endTime: new Date('2025-03-05T03:00:00Z'),
  };

  it('are shown on the school clock, wherever the server is', () => {
    expect(formatTime(lesson.startTime)).toBe('08:00');
    expect(formatDate(new Date('2026-12-31T20:00:00Z'))).toBe('1 Jan 2027');
  });

  it('put a lesson on its day, not on the day of its saved date', async () => {
    // Already Monday in Dhaka, still Sunday in UTC.
    vi.useFakeTimers({
      now: new Date('2026-12-27T20:00:00Z'),
      toFake: ['Date'],
    });
    prismaMock.lesson.findMany.mockResolvedValue([
      { ...lesson, day: 'FRIDAY' },
      { ...lesson, id: 2, day: 'MONDAY' },
    ]);
    const week = await getWeekLessons({});
    expect(week.map((item) => item.start.toISOString())).toEqual([
      '2026-12-28T02:00:00.000Z',
      '2027-01-01T02:00:00.000Z',
    ]);
    expect(week[0].end.toISOString()).toBe('2026-12-28T03:00:00.000Z');
  });

  it('go from the school clock to a moment and back', () => {
    const at = atSchoolTime('2026-12-31', 10 * 60 + 30);
    expect(at.toISOString()).toBe('2026-12-31T04:30:00.000Z');
    expect(schoolMinutes(at)).toBe(630);
  });

  it('must end after they start', () => {
    const input = {
      name: 'L',
      day: 'MONDAY',
      startTime: '2026-01-05T10:00',
      endTime: '2026-01-05T09:00',
      subjectId: 1,
      classId: 1,
      teacherId: 't',
    };
    expect(lessonSchema.safeParse(input).error?.issues[0].message).toMatch(
      /after the start/
    );
  });
});

it('survives odd values in the address bar', () => {
  expect(['3', '0', '-4', 'abc', undefined].map(pageFrom)).toEqual([
    3, 1, 1, 1, 1,
  ]);
  expect(['12', 'user_x', '1.5', '99999999999'].map(idFrom)).toEqual([
    12, 0, 0, 0,
  ]);
});

it('never places lessons by the clock of the visitor', () => {
  const dir = 'src/components/Schedule';
  readdirSync(dir).forEach((file) =>
    expect(readFileSync(`${dir}/${file}`, 'utf8')).not.toMatch(
      /\.(getHours|getMinutes|getDay|getDate|toDateString)\(/
    )
  );
});
