import { createAnnouncement } from '@/lib/actions/announcement.actions';
import { updateResult } from '@/lib/actions/result.action';
import {
  announcementSchema,
  classSchema,
  examSchema,
  resultSchema,
  studentSchema,
  teacherSchema,
} from '@/lib/schemas';
import { describe, expect, it } from 'vitest';
import { initialState, prismaMock, signIn } from './mocks';

const person = {
  username: 'rahim',
  password: '',
  name: 'Rahim',
  surname: 'Uddin',
  email: '',
  phone: '',
  address: 'Dhaka',
  bloodType: 'O+',
  birthday: '2015-01-01',
  sex: 'MALE',
};
const exam = { startTime: '2026-01-05T09:00', endTime: '2026-01-05T10:00' };

describe('schemas', () => {
  // Raw browser values are parsed by the form, then again by the server.
  it.each([
    [
      'student',
      studentSchema,
      { ...person, gradeId: '1', classId: '2', parentId: 'p' },
    ],
    ['teacher', teacherSchema, { ...person, subjects: ['1', '2'] }],
    [
      'class',
      classSchema,
      { name: '1A', capacity: '20', gradeId: '1', supervisorId: '' },
    ],
    [
      'announcement',
      announcementSchema,
      { title: 'T', description: 'D', date: '2026-01-05', classId: '' },
    ],
    ['exam', examSchema, { title: 'T', ...exam, lessonId: '3' }],
    [
      'result',
      resultSchema,
      {
        score: '85',
        resultType: 'EXAM',
        examId: '1',
        assignmentId: null,
        studentId: 's',
      },
    ],
  ])('%s accepts form input and its own output', (_name, schema, raw) => {
    const once = schema.parse(raw);
    expect(schema.parse(once)).toEqual(once);
  });

  it('stores blank unique fields as null, so two people can leave them empty', () => {
    const parsed = studentSchema.parse({
      ...person,
      gradeId: 1,
      classId: 1,
      parentId: 'p',
    });
    expect(parsed).toMatchObject({ email: null, phone: null });
  });

  it.each([
    ['no lesson', examSchema, { title: 'T', ...exam, lessonId: '' }],
    [
      'a null date',
      examSchema,
      { title: 'T', ...exam, startTime: null, lessonId: 1 },
    ],
    [
      'an empty score',
      resultSchema,
      { score: '', resultType: 'EXAM', examId: 1, studentId: 's' },
    ],
    [
      'a score over 100',
      resultSchema,
      { score: 101, resultType: 'EXAM', examId: 1, studentId: 's' },
    ],
    [
      'an exam result without an exam',
      resultSchema,
      { score: 1, resultType: 'EXAM', assignmentId: 1, studentId: 's' },
    ],
  ])('rejects %s', (_name, schema, raw) => {
    expect(schema.safeParse(raw).success).toBe(false);
  });
});

describe('server actions', () => {
  it('reject data that skipped the form', async () => {
    signIn('admin');
    const state = await createAnnouncement(initialState, { title: '' } as any);
    expect(state.message).toBe('Announcement title is required');
    expect(prismaMock.announcement.create).not.toHaveBeenCalled();
  });

  it('drop fields that are not in the schema', async () => {
    signIn('admin');
    await createAnnouncement(initialState, {
      title: 'T',
      description: 'D',
      date: new Date(),
      classId: null,
      extra: 'x',
    } as any);
    expect(
      prismaMock.announcement.create.mock.calls[0][0].data
    ).not.toHaveProperty('extra');
  });

  it('clear the old exam when a result moves to an assignment', async () => {
    signIn('admin');
    prismaMock.assignment.findFirst.mockResolvedValue({ id: 2 });
    prismaMock.student.findFirst.mockResolvedValue({ id: 's' });
    prismaMock.result.findUniqueOrThrow.mockResolvedValue({
      studentId: 's',
      examId: 9,
      assignmentId: null,
    });
    await updateResult(initialState, {
      id: 1,
      score: 70,
      resultType: 'ASSIGNMENT',
      examId: 9,
      assignmentId: 2,
      studentId: 's',
    });
    expect(prismaMock.result.update.mock.calls[0][0].data).toMatchObject({
      examId: null,
      assignmentId: 2,
    });
  });
});
