'use server';

import { prisma } from '../prisma';
import { ActionState, requireId, runAction } from '../run-action';
import { teacherSchema, TeacherSchema, textIdSchema } from '../schemas';
import { createAccount, deleteAccount, updateAccount } from '../user-account';

const toData = (input: TeacherSchema) => ({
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
});

const subjectIds = (input: TeacherSchema) =>
  input.subjects.map((id) => ({ id: Number(id) }));

export const createTeacher = async (
  currentState: ActionState,
  data: TeacherSchema
) =>
  runAction(
    { roles: ['admin'], schema: teacherSchema, data },
    async (input) => {
      await createAccount(input, 'teacher', (id) =>
        prisma.teacher.create({
          data: {
            id,
            ...toData(input),
            subjects: { connect: subjectIds(input) },
          },
        })
      );
    }
  );

export const updateTeacher = async (
  currentState: ActionState,
  data: TeacherSchema
) =>
  runAction(
    { roles: ['admin'], schema: teacherSchema, data },
    async (input) => {
      const id = requireId(input.id);
      await updateAccount(id, input, (tx) =>
        tx.teacher.update({
          where: { id },
          data: { ...toData(input), subjects: { set: subjectIds(input) } },
        })
      );
    }
  );

export const deleteTeacher = async (
  currentState: ActionState,
  data: FormData
) =>
  runAction(
    { roles: ['admin'], schema: textIdSchema, data, isDelete: true },
    async ({ id }) => {
      await deleteAccount(id, (tx) => tx.teacher.delete({ where: { id } }));
    }
  );
