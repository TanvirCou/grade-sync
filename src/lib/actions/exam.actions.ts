'use server';

import { ActionError } from '../errors';
import { assertLessonAccess, lessonScope } from '../ownership';
import { prisma } from '../prisma';
import { ActionState, requireId, runAction } from '../run-action';
import { examSchema, ExamSchema, numericIdSchema } from '../schemas';

const toData = (input: ExamSchema) => ({
  title: input.title,
  startTime: input.startTime,
  endTime: input.endTime,
  lessonId: input.lessonId,
});

export const createExam = async (currentState: ActionState, data: ExamSchema) =>
  runAction(
    { roles: ['admin', 'teacher'], schema: examSchema, data },
    async (input, user) => {
      await assertLessonAccess(user, input.lessonId);
      await prisma.exam.create({ data: toData(input) });
    }
  );

export const updateExam = async (currentState: ActionState, data: ExamSchema) =>
  runAction(
    { roles: ['admin', 'teacher'], schema: examSchema, data },
    async (input, user) => {
      await assertLessonAccess(user, input.lessonId);
      await prisma.exam.update({
        where: { id: requireId(input.id), lesson: lessonScope(user) },
        data: toData(input),
      });
    }
  );

export const deleteExam = async (currentState: ActionState, data: FormData) =>
  runAction(
    {
      roles: ['admin', 'teacher'],
      schema: numericIdSchema,
      data,
      isDelete: true,
    },
    async ({ id }, user) => {
      // Without it the marks would lose their subject and their teacher.
      const results = await prisma.result.count({
        where: { examId: id, exam: { lesson: lessonScope(user) } },
      });
      if (results > 0) {
        throw new ActionError(
          'This exam has results. Delete those results first.'
        );
      }
      await prisma.exam.delete({ where: { id, lesson: lessonScope(user) } });
    }
  );
