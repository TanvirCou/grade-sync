'use server';

import { ActionError } from '../errors';
import { prisma } from '../prisma';
import { ActionState, requireId, runAction } from '../run-action';
import { classSchema, ClassSchema, numericIdSchema } from '../schemas';

const toData = (input: ClassSchema) => ({
  name: input.name,
  capacity: input.capacity,
  gradeId: input.gradeId,
  supervisorId: input.supervisorId,
});

export const createClass = async (
  currentState: ActionState,
  data: ClassSchema
) =>
  runAction({ roles: ['admin'], schema: classSchema, data }, async (input) => {
    await prisma.class.create({ data: toData(input) });
  });

export const updateClass = async (
  currentState: ActionState,
  data: ClassSchema
) =>
  runAction({ roles: ['admin'], schema: classSchema, data }, async (input) => {
    await prisma.class.update({
      where: { id: requireId(input.id) },
      data: toData(input),
    });
  });

export const deleteClass = async (currentState: ActionState, data: FormData) =>
  runAction(
    {
      roles: ['admin'],
      schema: numericIdSchema,
      data,
      isDelete: true,
    },
    async ({ id }) => {
      // Without their class, these would be shown to the whole school.
      const [events, announcements] = await Promise.all([
        prisma.event.count({ where: { classId: id } }),
        prisma.announcement.count({ where: { classId: id } }),
      ]);
      if (events + announcements > 0) {
        throw new ActionError(
          'This class has events or announcements. Delete them first.'
        );
      }
      await prisma.class.delete({ where: { id } });
    }
  );
