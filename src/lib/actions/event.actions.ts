'use server';

import { prisma } from '../prisma';
import { ActionState, requireId, runAction } from '../run-action';
import { eventSchema, EventSchema, numericIdSchema } from '../schemas';

const toData = (input: EventSchema) => ({
  title: input.title,
  description: input.description,
  startTime: input.startTime,
  endTime: input.endTime,
  classId: input.classId,
});

export const createEvent = async (
  currentState: ActionState,
  data: EventSchema
) =>
  runAction({ roles: ['admin'], schema: eventSchema, data }, async (input) => {
    await prisma.event.create({ data: toData(input) });
  });

export const updateEvent = async (
  currentState: ActionState,
  data: EventSchema
) =>
  runAction({ roles: ['admin'], schema: eventSchema, data }, async (input) => {
    await prisma.event.update({
      where: { id: requireId(input.id) },
      data: toData(input),
    });
  });

export const deleteEvent = async (currentState: ActionState, data: FormData) =>
  runAction(
    {
      roles: ['admin'],
      schema: numericIdSchema,
      data,
      isDelete: true,
    },
    async ({ id }) => {
      await prisma.event.delete({ where: { id } });
    }
  );
