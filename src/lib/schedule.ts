import { Day, Prisma } from '@prisma/client';
import { prisma } from './prisma';
import {
  addDays,
  atSchoolTime,
  mondayOf,
  schoolMinutes,
  schoolToday,
} from './school-days';
import { fullName } from './utils';

const DAYS: Day[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'];

export type ScheduledLesson = {
  id: number;
  subject: string;
  className: string;
  teacher: string;
  start: Date;
  end: Date;
};

export const getWeekLessons = async (
  where: Prisma.LessonWhereInput
): Promise<ScheduledLesson[]> => {
  const lessons = await prisma.lesson.findMany({
    where,
    include: {
      subject: { select: { name: true } },
      class: { select: { name: true } },
      teacher: { select: { name: true, surname: true } },
    },
  });

  // A lesson repeats every week on its day; only the time of its saved dates
  // counts.
  const monday = mondayOf(schoolToday());
  return lessons
    .map((lesson) => {
      const day = addDays(monday, DAYS.indexOf(lesson.day));
      return {
        id: lesson.id,
        subject: lesson.subject.name,
        className: lesson.class.name,
        teacher: fullName(lesson.teacher),
        start: atSchoolTime(day, schoolMinutes(lesson.startTime)),
        end: atSchoolTime(day, schoolMinutes(lesson.endTime)),
      };
    })
    .sort((a, b) => a.start.getTime() - b.start.getTime());
};
