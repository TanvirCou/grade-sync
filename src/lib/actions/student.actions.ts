'use server';

import { ActionError } from '../errors';
import { prisma } from '../prisma';
import { ActionState, requireId, runAction } from '../run-action';
import { studentSchema, StudentSchema, textIdSchema } from '../schemas';
import { createAccount, deleteAccount, updateAccount } from '../user-account';

const toData = (input: StudentSchema) => ({
  username: input.username,
  name: input.name,
  surname: input.surname,
  email: input.email,
  phone: input.phone,
  address: input.address,
  img: input.img,
  bloodType: input.bloodType,
  sex: input.sex,
  birthday: input.birthday,
  gradeId: input.gradeId,
  classId: input.classId,
  parentId: input.parentId,
});

const assertPlace = async ({ classId, gradeId }: StudentSchema) => {
  const classItem = await prisma.class.findUnique({
    where: { id: classId },
    include: { _count: { select: { students: true } } },
  });
  if (!classItem) throw new ActionError('Class not found.');
  if (classItem.gradeId !== gradeId) {
    throw new ActionError(
      `Class ${classItem.name} is in another grade. Check the grade and class.`
    );
  }
  if (classItem._count.students >= classItem.capacity) {
    throw new ActionError('This class is already full.');
  }
};

export const createStudent = async (
  currentState: ActionState,
  data: StudentSchema
) =>
  runAction(
    { roles: ['admin'], schema: studentSchema, data },
    async (input) => {
      await assertPlace(input);
      await createAccount(input, 'student', (id) =>
        prisma.student.create({ data: { id, ...toData(input) } })
      );
    }
  );

export const updateStudent = async (
  currentState: ActionState,
  data: StudentSchema
) =>
  runAction(
    { roles: ['admin'], schema: studentSchema, data },
    async (input) => {
      const id = requireId(input.id);
      const before = await prisma.student.findUniqueOrThrow({ where: { id } });
      if (before.classId !== input.classId) await assertPlace(input);
      else if (before.gradeId !== input.gradeId) {
        throw new ActionError('To change the grade, choose a class in it too.');
      }
      await updateAccount(id, input, (tx) =>
        tx.student.update({ where: { id }, data: { ...toData(input) } })
      );
    }
  );

export const deleteStudent = async (
  currentState: ActionState,
  data: FormData
) =>
  runAction(
    { roles: ['admin'], schema: textIdSchema, data, isDelete: true },
    async ({ id }) => {
      await deleteAccount(id, async (tx) => {
        await tx.attendance.deleteMany({ where: { studentId: id } });
        await tx.result.deleteMany({ where: { studentId: id } });
        await tx.student.delete({ where: { id } });
      });
    }
  );
