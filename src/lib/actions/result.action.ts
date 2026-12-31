'use server';

import { Prisma } from '@prisma/client';
import { CurrentUser } from '../auth';
import { ActionError } from '../errors';
import { announceResult, correctResult, dropResult } from '../notifications';
import { assertInClass, lessonScope } from '../ownership';
import { prisma } from '../prisma';
import { ActionState, requireId, runAction } from '../run-action';
import { numericIdSchema, resultSchema, ResultSchema } from '../schemas';

// A result belongs to an exam or an assignment, never both.
const toData = (input: ResultSchema) => ({
  score: input.score,
  resultType: input.resultType,
  examId: input.resultType === 'EXAM' ? input.examId : null,
  assignmentId: input.resultType === 'ASSIGNMENT' ? input.assignmentId : null,
  studentId: input.studentId,
});

const assertSourceAccess = async (user: CurrentUser, input: ResultSchema) => {
  const { examId, assignmentId } = toData(input);
  const lesson = lessonScope(user);

  const source = examId
    ? await prisma.exam.findFirst({
        where: { id: examId, lesson },
        select: { id: true },
      })
    : await prisma.assignment.findFirst({
        where: { id: assignmentId!, lesson },
        select: { id: true },
      });

  if (!source) {
    throw new ActionError('This exam or assignment is not one of yours.');
  }
};

const lessonOf = ({ examId, assignmentId }: ReturnType<typeof toData>) =>
  examId
    ? { exams: { some: { id: examId } } }
    : { assignments: { some: { id: assignmentId! } } };

const assertNotMarked = async (
  { studentId, examId, assignmentId }: ReturnType<typeof toData>,
  id?: number
) => {
  const marked = await prisma.result.findFirst({
    where: {
      studentId,
      ...(examId ? { examId } : { assignmentId }),
      ...(id && { id: { not: id } }),
    },
    select: { id: true },
  });
  if (marked) {
    throw new ActionError(
      'This student already has a result for this. Edit that one.'
    );
  }
};

const resultScope = (user: CurrentUser): Pick<Prisma.ResultWhereInput, 'OR'> =>
  user.role === 'admin'
    ? {}
    : {
        OR: [
          { exam: { lesson: { teacherId: user.id } } },
          { assignment: { lesson: { teacherId: user.id } } },
        ],
      };

export const createResult = async (
  currentState: ActionState,
  data: ResultSchema
) =>
  runAction(
    { roles: ['admin', 'teacher'], schema: resultSchema, data },
    async (input, user) => {
      await assertSourceAccess(user, input);
      const data = toData(input);
      await assertInClass(data.studentId, lessonOf(data));
      await assertNotMarked(data);
      const { id } = await prisma.result.create({ data });
      announceResult(id);
    }
  );

export const updateResult = async (
  currentState: ActionState,
  data: ResultSchema
) =>
  runAction(
    { roles: ['admin', 'teacher'], schema: resultSchema, data },
    async (input, user) => {
      await assertSourceAccess(user, input);
      const id = requireId(input.id);
      const data = toData(input);
      const where = { id, ...resultScope(user) };
      const before = await prisma.result.findUniqueOrThrow({ where });
      if (
        before.studentId !== data.studentId ||
        before.examId !== data.examId ||
        before.assignmentId !== data.assignmentId
      ) {
        await assertInClass(data.studentId, lessonOf(data));
      }
      await assertNotMarked(data, id);

      await prisma.result.update({ where, data });
      correctResult(id);
    }
  );

export const deleteResult = async (currentState: ActionState, data: FormData) =>
  runAction(
    {
      roles: ['admin', 'teacher'],
      schema: numericIdSchema,
      data,
      isDelete: true,
    },
    async ({ id }, user) => {
      await prisma.result.delete({ where: { id, ...resultScope(user) } });
      dropResult(id);
    }
  );
