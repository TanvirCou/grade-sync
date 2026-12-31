import Panel, { EmptyNote } from '@/components/ui/Panel';
import { prisma } from '@/lib/prisma';
import { TIME_ZONE } from '@/lib/school-days';
import { toneFill, toneFor } from '@/lib/tones';
import { Prisma } from '@prisma/client';

const lessonFields = {
  lesson: {
    select: {
      subject: { select: { name: true } },
      class: { select: { name: true } },
    },
  },
};

const ComingUp = async ({
  lesson,
  showClass = false,
}: {
  lesson: Prisma.LessonWhereInput;
  showClass?: boolean;
}) => {
  const now = new Date();
  const [exams, assignments] = await Promise.all([
    prisma.exam.findMany({
      where: { lesson, startTime: { gte: now } },
      include: lessonFields,
      orderBy: { startTime: 'asc' },
      take: 5,
    }),
    prisma.assignment.findMany({
      where: { lesson, dueDate: { gte: now } },
      include: lessonFields,
      orderBy: { dueDate: 'asc' },
      take: 5,
    }),
  ]);

  const items = [
    ...exams.map((exam) => ({ ...exam, kind: 'Exam', date: exam.startTime })),
    ...assignments.map((assignment) => ({
      ...assignment,
      kind: 'Due',
      date: assignment.dueDate,
    })),
  ]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, 5);

  return (
    <Panel title="Coming up">
      {items.length === 0 ? (
        <EmptyNote>No exams or assignments ahead.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => {
            const subject = item.lesson.subject.name;
            return (
              <li
                key={`${item.kind}-${item.id}`}
                className="flex items-center gap-3"
              >
                <time
                  dateTime={item.date.toISOString()}
                  className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg leading-none ${toneFill[toneFor(subject)]}`}
                >
                  <span className="text-base font-semibold">
                    {item.date.toLocaleDateString('en-GB', {
                      day: 'numeric',
                      timeZone: TIME_ZONE,
                    })}
                  </span>
                  <span className="mt-1 text-[11px]">
                    {item.date.toLocaleDateString('en-GB', {
                      month: 'short',
                      timeZone: TIME_ZONE,
                    })}
                  </span>
                </time>
                <div className="min-w-0">
                  <p className="truncate font-medium">{item.title}</p>
                  <p className="truncate text-[13px] text-muted">
                    {item.kind === 'Exam' ? 'Exam in' : 'Assignment for'}{' '}
                    {subject}
                    {showClass && `, ${item.lesson.class.name}`}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
};

export default ComingUp;
