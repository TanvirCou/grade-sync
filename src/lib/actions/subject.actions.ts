'use server';

import { prisma } from '../prisma';
import { ActionState, requireId, runAction } from '../run-action';
import { numericIdSchema, subjectSchema, SubjectSchema } from '../schemas';

export const createSubject = async (
  currentState: ActionState,
  data: SubjectSchema
) =>
  runAction(
    { roles: ['admin'], schema: subjectSchema, data },
    async (input) => {
      await prisma.subject.create({
        data: {
          name: input.name,
          teachers: { connect: input.teachers.map((id) => ({ id })) },
        },
      });
    }
  );

export const updateSubject = async (
  currentState: ActionState,
  data: SubjectSchema
) =>
  runAction(
    { roles: ['admin'], schema: subjectSchema, data },
    async (input) => {
      await prisma.subject.update({
        where: { id: requireId(input.id) },
        data: {
          name: input.name,
          teachers: { set: input.teachers.map((id) => ({ id })) },
        },
      });
    }
  );

export const deleteSubject = async (
  currentState: ActionState,
  data: FormData
) =>
  runAction(
    { roles: ['admin'], schema: numericIdSchema, data, isDelete: true },
    async ({ id }) => {
      await prisma.subject.delete({ where: { id } });
    }
  );
