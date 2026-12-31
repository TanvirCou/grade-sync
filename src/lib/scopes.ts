import { Prisma } from '@prisma/client';
import { CurrentUser } from './auth';

// What each person may read. Every filter below is combined with AND, so
// nothing a user (or an AI model) asks for can widen it.

const NOBODY = { id: { in: [] as string[] } };

/** Students a person is responsible for, is, or is the parent of. */
export const studentScope = (user: CurrentUser): Prisma.StudentWhereInput => {
  switch (user.role) {
    case 'admin':
      return {};
    case 'teacher':
      return {
        class: {
          OR: [
            { supervisorId: user.id },
            { lessons: { some: { teacherId: user.id } } },
          ],
        },
      };
    case 'student':
      return { id: user.id };
    case 'parent':
      return { parentId: user.id };
    default:
      return NOBODY;
  }
};

/** Lessons a teacher gives or supervises, or a student attends. */
export const readableLessons = (user: CurrentUser): Prisma.LessonWhereInput => {
  switch (user.role) {
    case 'admin':
      return {};
    case 'teacher':
      return {
        OR: [{ teacherId: user.id }, { class: { supervisorId: user.id } }],
      };
    default:
      return { class: { students: { some: studentScope(user) } } };
  }
};

/** Attendance and results: the right student and the right lesson. */
export const attendanceScope = (
  user: CurrentUser
): Prisma.AttendanceWhereInput =>
  user.role === 'teacher'
    ? { lesson: readableLessons(user) }
    : { student: studentScope(user) };

export const resultReadScope = (user: CurrentUser): Prisma.ResultWhereInput => {
  if (user.role !== 'teacher') return { student: studentScope(user) };
  const lesson = readableLessons(user);
  return { OR: [{ exam: { lesson } }, { assignment: { lesson } }] };
};
