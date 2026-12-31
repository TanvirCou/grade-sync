import * as announcement from '@/lib/actions/announcement.actions';
import * as assignment from '@/lib/actions/assignment.actions';
import * as attendance from '@/lib/actions/attendance.actions';
import * as classes from '@/lib/actions/class.actions';
import * as event from '@/lib/actions/event.actions';
import * as exam from '@/lib/actions/exam.actions';
import * as lesson from '@/lib/actions/lesson.actions';
import * as parent from '@/lib/actions/parent.actions';
import * as result from '@/lib/actions/result.action';
import * as student from '@/lib/actions/student.actions';
import * as subject from '@/lib/actions/subject.actions';
import * as teacher from '@/lib/actions/teacher.actions';
import { describe, expect, it } from 'vitest';
import { allMocks, idForm, initialState, prismaMock, signIn } from './mocks';

type AnyAction = (
  state: typeof initialState,
  data: any
) => Promise<{ success: boolean; message?: string }>;

const adminOnly = Object.entries({
  ...announcement,
  ...classes,
  ...event,
  ...lesson,
  ...parent,
  ...student,
  ...subject,
  ...teacher,
}) as [string, AnyAction][];

const adminAndTeacher = Object.entries({
  ...assignment,
  ...attendance,
  ...exam,
  ...result,
}) as [string, AnyAction][];

const expectRefused = async (action: AnyAction, message: string) => {
  const state = await action(initialState, idForm(1));
  expect(state).toMatchObject({ success: false, message });
  allMocks().forEach((mock) => expect(mock).not.toHaveBeenCalled());
};

const NOT_ALLOWED = 'You do not have permission to do this.';

it('covers every server action', () => {
  expect(adminOnly.length + adminAndTeacher.length).toBe(36);
});

describe.each([...adminOnly, ...adminAndTeacher])('%s', (_name, action) => {
  it('refuses a signed-out caller', () =>
    expectRefused(action, 'Please sign in first.'));

  it.each(['student', 'parent'])('refuses a %s', (role) => {
    signIn(role);
    return expectRefused(action, NOT_ALLOWED);
  });
});

it.each(adminOnly)('%s refuses a teacher', (_name, action) => {
  signIn('teacher');
  return expectRefused(action, NOT_ALLOWED);
});

describe('teacher ownership', () => {
  const start = new Date('2026-01-05T09:00');
  const end = new Date('2026-01-05T10:00');
  const examInput = { id: 5, title: 'T', startTime: start, endTime: end };

  it('looks the lesson up by lesson id, not exam id', async () => {
    signIn('teacher', 'teacher-1');
    prismaMock.lesson.findFirst.mockResolvedValue({ id: 9 });

    const state = await exam.updateExam(initialState, {
      ...examInput,
      lessonId: 9,
    });

    expect(state.success).toBe(true);
    expect(prismaMock.lesson.findFirst.mock.calls[0][0].where).toEqual({
      id: 9,
      teacherId: 'teacher-1',
    });
    expect(prismaMock.exam.update.mock.calls[0][0].where).toEqual({
      id: 5,
      lesson: { teacherId: 'teacher-1' },
    });
  });

  it('refuses an exam, assignment or attendance on another lesson', async () => {
    signIn('teacher');
    prismaMock.lesson.findFirst.mockResolvedValue(null);

    const states = [
      await exam.createExam(initialState, { ...examInput, lessonId: 9 }),
      await assignment.createAssignment(initialState, {
        title: 'T',
        startTime: start,
        dueTime: end,
        lessonId: 9,
      }),
      await attendance.createAttendance(initialState, {
        date: start,
        attendanceStatus: 'PRESENT',
        lessonId: 9,
        studentId: 's1',
      }),
    ];

    states.forEach((state) => expect(state.success).toBe(false));
    expect(prismaMock.exam.create).not.toHaveBeenCalled();
    expect(prismaMock.assignment.create).not.toHaveBeenCalled();
    expect(prismaMock.attendance.create).not.toHaveBeenCalled();
  });

  it("refuses a result on another teacher's exam", async () => {
    signIn('teacher');
    prismaMock.exam.findFirst.mockResolvedValue(null);

    const state = await result.createResult(initialState, {
      score: 80,
      resultType: 'EXAM',
      examId: 3,
      assignmentId: null,
      studentId: 's1',
    });

    expect(state.success).toBe(false);
    expect(prismaMock.result.create).not.toHaveBeenCalled();
  });

  it('scopes a teacher delete to their own lessons', async () => {
    signIn('teacher', 'teacher-1');
    await result.deleteResult(initialState, idForm(4));
    expect(prismaMock.result.delete.mock.calls[0][0].where).toEqual({
      id: 4,
      OR: [
        { exam: { lesson: { teacherId: 'teacher-1' } } },
        { assignment: { lesson: { teacherId: 'teacher-1' } } },
      ],
    });
  });
});
