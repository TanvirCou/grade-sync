'use server';

import { prisma } from '../prisma';
import { ActionState, requireId, runAction } from '../run-action';
import {
  announcementSchema,
  AnnouncementSchema,
  numericIdSchema,
} from '../schemas';

const toData = (input: AnnouncementSchema) => ({
  title: input.title,
  description: input.description,
  date: input.date,
  classId: input.classId,
});

export const createAnnouncement = async (
  currentState: ActionState,
  data: AnnouncementSchema
) =>
  runAction(
    { roles: ['admin'], schema: announcementSchema, data },
    async (input) => {
      await prisma.announcement.create({ data: toData(input) });
    }
  );

export const updateAnnouncement = async (
  currentState: ActionState,
  data: AnnouncementSchema
) =>
  runAction(
    { roles: ['admin'], schema: announcementSchema, data },
    async (input) => {
      await prisma.announcement.update({
        where: { id: requireId(input.id) },
        data: toData(input),
      });
    }
  );

export const deleteAnnouncement = async (
  currentState: ActionState,
  data: FormData
) =>
  runAction(
    {
      roles: ['admin'],
      schema: numericIdSchema,
      data,
      isDelete: true,
    },
    async ({ id }) => {
      await prisma.announcement.delete({ where: { id } });
    }
  );
