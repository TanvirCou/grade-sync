'use server';

import { prisma } from '../prisma';
import { ActionState, requireId, runAction } from '../run-action';
import { lessonSchema, LessonSchema, numericIdSchema } from '../schemas';

const toData = (input: LessonSchema) => ({
  name: input.name,
  day: input.day,
  startTime: input.startTime,
  endTime: input.endTime,
  subjectId: input.subjectId,
  classId: input.classId,
  teacherId: input.teacherId,
});

export const createLesson = async (
  currentState: ActionState,
  data: LessonSchema
) =>
  runAction({ roles: ['admin'], schema: lessonSchema, data }, async (input) => {
    await prisma.lesson.create({ data: toData(input) });
  });

export const updateLesson = async (
  currentState: ActionState,
  data: LessonSchema
) =>
  runAction({ roles: ['admin'], schema: lessonSchema, data }, async (input) => {
    await prisma.lesson.update({
      where: { id: requireId(input.id) },
      data: toData(input),
    });
  });

export const deleteLesson = async (currentState: ActionState, data: FormData) =>
  runAction(
    {
      roles: ['admin'],
      schema: numericIdSchema,
      data,
      isDelete: true,
    },
    async ({ id }) => {
      await prisma.lesson.delete({ where: { id } });
    }
  );
