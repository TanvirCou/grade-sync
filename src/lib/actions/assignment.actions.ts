'use server';

import { ActionError } from '../errors';
import { assertLessonAccess, lessonScope } from '../ownership';
import { prisma } from '../prisma';
import { ActionState, requireId, runAction } from '../run-action';
import {
  assignmentSchema,
  AssignmentSchema,
  numericIdSchema,
} from '../schemas';

const toData = (input: AssignmentSchema) => ({
  title: input.title,
  startDate: input.startTime,
  dueDate: input.dueTime,
  lessonId: input.lessonId,
});

export const createAssignment = async (
  currentState: ActionState,
  data: AssignmentSchema
) =>
  runAction(
    { roles: ['admin', 'teacher'], schema: assignmentSchema, data },
    async (input, user) => {
      await assertLessonAccess(user, input.lessonId);
      await prisma.assignment.create({ data: toData(input) });
    }
  );

export const updateAssignment = async (
  currentState: ActionState,
  data: AssignmentSchema
) =>
  runAction(
    { roles: ['admin', 'teacher'], schema: assignmentSchema, data },
    async (input, user) => {
      await assertLessonAccess(user, input.lessonId);
      await prisma.assignment.update({
        where: { id: requireId(input.id), lesson: lessonScope(user) },
        data: toData(input),
      });
    }
  );

export const deleteAssignment = async (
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
      // Without it the marks would lose their subject and their teacher.
      const results = await prisma.result.count({
        where: { assignmentId: id },
      });
      if (results > 0) {
        throw new ActionError(
          'This assignment has results. Delete those results first.'
        );
      }
      await prisma.assignment.delete({
        where: { id, lesson: lessonScope(user) },
      });
    }
  );
