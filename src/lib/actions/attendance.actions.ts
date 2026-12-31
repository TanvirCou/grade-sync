'use server';

import { ActionError } from '../errors';
import { announceAttendance } from '../notifications';
import { assertInClass, assertLessonAccess, lessonScope } from '../ownership';
import { prisma } from '../prisma';
import { ActionState, requireId, runAction } from '../run-action';
import { addDays, dayKey } from '../school-days';
import {
  attendanceSchema,
  AttendanceSchema,
  numericIdSchema,
} from '../schemas';

const toData = (input: AttendanceSchema) => ({
  date: input.date,
  present: input.attendanceStatus === 'PRESENT',
  studentId: input.studentId,
  lessonId: input.lessonId,
});

// One mark per student, lesson and day; two could contradict each other.
const assertNotTaken = async (
  { date, studentId, lessonId }: ReturnType<typeof toData>,
  id?: number
) => {
  const day = dayKey(date);
  const taken = await prisma.attendance.findFirst({
    where: {
      studentId,
      lessonId,
      date: {
        gte: new Date(`${day}T00:00:00.000Z`),
        lt: new Date(`${addDays(day, 1)}T00:00:00.000Z`),
      },
      ...(id && { id: { not: id } }),
    },
    select: { id: true },
  });
  if (taken) {
    throw new ActionError(
      'Attendance for this student, lesson and day is already there. Edit that one.'
    );
  }
};

export const createAttendance = async (
  currentState: ActionState,
  data: AttendanceSchema
) =>
  runAction(
    { roles: ['admin', 'teacher'], schema: attendanceSchema, data },
    async (input, user) => {
      await assertLessonAccess(user, input.lessonId);
      const data = toData(input);
      await assertInClass(data.studentId, { id: data.lessonId });
      await assertNotTaken(data);
      await prisma.attendance.create({ data });
      announceAttendance(data);
    }
  );

export const updateAttendance = async (
  currentState: ActionState,
  data: AttendanceSchema
) =>
  runAction(
    { roles: ['admin', 'teacher'], schema: attendanceSchema, data },
    async (input, user) => {
      await assertLessonAccess(user, input.lessonId);
      const id = requireId(input.id);
      const data = toData(input);
      const where = { id, lesson: lessonScope(user) };
      const before = await prisma.attendance.findUniqueOrThrow({ where });
      const moved =
        before.studentId !== data.studentId ||
        before.lessonId !== data.lessonId;
      // Someone who has changed class since keeps their old marks editable.
      if (moved) await assertInClass(data.studentId, { id: data.lessonId });
      await assertNotTaken(data, id);

      await prisma.attendance.update({ where, data });
      // First take back what the old mark announced, then announce the new.
      announceAttendance({ ...before, present: true }, data);
    }
  );

export const deleteAttendance = async (
  currentState: ActionState,
  data: FormData
) =>
  runAction(
    {
      roles: ['admin', 'teacher'],
      schema: numericIdSchema,
      data,
      isDelete: true,
    },
    async ({ id }, user) => {
      const removed = await prisma.attendance.delete({
        where: { id, lesson: lessonScope(user) },
      });
      announceAttendance({ ...removed, present: true });
    }
  );
