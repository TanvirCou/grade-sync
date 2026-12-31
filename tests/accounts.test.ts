import { ClerkAPIResponseError } from '@clerk/shared/error';
import { deleteParent } from '@/lib/actions/parent.actions';
import {
  createStudent,
  deleteStudent,
  updateStudent,
} from '@/lib/actions/student.actions';
import { deleteTeacher } from '@/lib/actions/teacher.actions';
import { Prisma } from '@prisma/client';
import { beforeEach, expect, it } from 'vitest';
import { clerkUsers, idForm, initialState, prismaMock, signIn } from './mocks';

const input = {
  id: 'user_1',
  username: 'rahim',
  password: 'new-password',
  name: 'Rahim',
  surname: 'Uddin',
  email: null,
  phone: null,
  address: 'Dhaka',
  bloodType: 'O+',
  birthday: new Date('2015-01-01'),
  sex: 'MALE' as const,
  gradeId: 1,
  classId: 1,
  parentId: 'parent_1',
};

const clerkError = (status: number, message: string) =>
  new ClerkAPIResponseError(message, {
    status,
    data: [{ code: 'error', message, long_message: message }],
  });

beforeEach(() => {
  signIn('admin');
  prismaMock.class.findUnique.mockResolvedValue({
    gradeId: 1,
    capacity: 20,
    _count: { students: 3 },
  });
  prismaMock.student.findUniqueOrThrow.mockResolvedValue({
    classId: 1,
    gradeId: 1,
  });
});

it('sends a new password to Clerk but never to the database', async () => {
  const state = await updateStudent(initialState, input);

  expect(state.success).toBe(true);
  expect(clerkUsers.updateUser.mock.calls[0][1].password).toBe('new-password');
  expect(prismaMock.student.update.mock.calls[0][0].data).not.toHaveProperty(
    'password'
  );
});

it('leaves the password alone when the field is empty', async () => {
  await updateStudent(initialState, { ...input, password: '' });
  expect(clerkUsers.updateUser.mock.calls[0][1]).not.toHaveProperty('password');
});

it('does not touch Clerk when the database update fails', async () => {
  prismaMock.student.update.mockRejectedValue(new Error('db down'));
  const state = await updateStudent(initialState, input);

  expect(state.success).toBe(false);
  expect(clerkUsers.updateUser).not.toHaveBeenCalled();
});

it('removes the Clerk user when the database insert fails', async () => {
  prismaMock.student.create.mockRejectedValue(
    new Prisma.PrismaClientKnownRequestError('duplicate', {
      code: 'P2002',
      clientVersion: 'test',
      meta: { target: ['email'] },
    })
  );
  const state = await createStudent(initialState, input);

  expect(state.message).toBe('This email is already in use.');
  expect(clerkUsers.deleteUser).toHaveBeenCalledWith('user_new');
});

it('requires a password for a new account', async () => {
  const state = await createStudent(initialState, { ...input, password: '' });
  expect(state.message).toBe('Password is required!');
  expect(clerkUsers.createUser).not.toHaveBeenCalled();
});

it('refuses a student when the class is full', async () => {
  prismaMock.class.findUnique.mockResolvedValue({
    gradeId: 1,
    capacity: 20,
    _count: { students: 21 },
  });
  const state = await createStudent(initialState, input);
  expect(state.message).toBe('This class is already full.');
  expect(clerkUsers.createUser).not.toHaveBeenCalled();
});

it('shows the reason Clerk gives', async () => {
  clerkUsers.createUser.mockRejectedValue(
    clerkError(422, 'That username is taken.')
  );
  const state = await createStudent(initialState, input);
  expect(state.message).toBe('That username is taken.');
  expect(prismaMock.student.create).not.toHaveBeenCalled();
});

it('keeps the Clerk user when the database delete fails', async () => {
  prismaMock.student.delete.mockRejectedValue(new Error('db down'));
  const state = await deleteStudent(initialState, idForm('user_1'));
  expect(state.success).toBe(false);
  expect(clerkUsers.deleteUser).not.toHaveBeenCalled();
});

it('fails the delete, so it rolls back, when Clerk is unavailable', async () => {
  clerkUsers.deleteUser.mockRejectedValue(clerkError(500, 'Unavailable'));
  const state = await deleteTeacher(initialState, idForm('user_1'));
  expect(state.success).toBe(false);
  await expect(prismaMock.$transaction.mock.results[0].value).rejects.toThrow();
});

it('deletes a seeded person who has no Clerk login', async () => {
  clerkUsers.deleteUser.mockRejectedValue(clerkError(404, 'Not found'));
  const state = await deleteTeacher(initialState, idForm('teacher1'));
  expect(state.success).toBe(true);
});

it('refuses to delete a parent who still has students', async () => {
  prismaMock.student.count.mockResolvedValue(2);
  const state = await deleteParent(initialState, idForm('parent_1'));
  expect(state.success).toBe(false);
  expect(prismaMock.student.deleteMany).not.toHaveBeenCalled();
  expect(prismaMock.parent.delete).not.toHaveBeenCalled();
});
