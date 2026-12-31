'use server';

import { ActionError } from '../errors';
import { prisma } from '../prisma';
import { ActionState, requireId, runAction } from '../run-action';
import { parentSchema, ParentSchema, textIdSchema } from '../schemas';
import { createAccount, deleteAccount, updateAccount } from '../user-account';

const toData = (input: ParentSchema) => ({
  username: input.username,
  name: input.name,
  surname: input.surname,
  email: input.email,
  phone: input.phone,
  address: input.address,
});

const childIds = (input: ParentSchema) =>
  (input.studentsId ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
    .map((id) => ({ id }));

export const createParent = async (
  currentState: ActionState,
  data: ParentSchema
) =>
  runAction({ roles: ['admin'], schema: parentSchema, data }, async (input) => {
    await createAccount(input, 'parent', (id) =>
      prisma.parent.create({
        data: { id, ...toData(input), students: { connect: childIds(input) } },
      })
    );
  });

export const updateParent = async (
  currentState: ActionState,
  data: ParentSchema
) =>
  runAction({ roles: ['admin'], schema: parentSchema, data }, async (input) => {
    const id = requireId(input.id);
    await updateAccount(id, input, (tx) =>
      tx.parent.update({
        where: { id },
        data: {
          ...toData(input),
          ...(input.studentsId !== undefined && {
            students: { set: childIds(input) },
          }),
        },
      })
    );
  });

export const deleteParent = async (currentState: ActionState, data: FormData) =>
  runAction(
    { roles: ['admin'], schema: textIdSchema, data, isDelete: true },
    async ({ id }) => {
      const children = await prisma.student.count({ where: { parentId: id } });
      if (children > 0) {
        throw new ActionError(
          'This parent still has students. Move or delete them first.'
        );
      }

      await deleteAccount(id, (tx) => tx.parent.delete({ where: { id } }));
    }
  );
