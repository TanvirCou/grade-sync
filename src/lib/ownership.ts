import { Prisma } from '@prisma/client';
import { CurrentUser } from './auth';
import { ActionError } from './errors';
import { prisma } from './prisma';

// Admins may use any lesson; teachers only the lessons they teach.
export const lessonScope = (user: CurrentUser) =>
  user.role === 'admin' ? {} : { teacherId: user.id };

export const assertLessonAccess = async (
  user: CurrentUser,
  lessonId: number
) => {
  if (user.role === 'admin') return;

  const lesson = await prisma.lesson.findFirst({
    where: { id: lessonId, teacherId: user.id },
    select: { id: true },
  });
  if (!lesson) throw new ActionError('This is not one of your lessons.');
};

/** Marks and registers only make sense for students of the lesson's class. */
export const assertInClass = async (
  studentId: string,
  lesson: Prisma.LessonWhereInput
) => {
  const student = await prisma.student.findFirst({
    where: { id: studentId, class: { lessons: { some: lesson } } },
    select: { id: true },
  });
  if (!student) {
    throw new ActionError('This student is not in the class of this lesson.');
  }
};
