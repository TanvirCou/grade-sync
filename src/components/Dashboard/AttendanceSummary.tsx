import Panel, { EmptyNote } from '@/components/ui/Panel';
import { prisma } from '@/lib/prisma';
import { periodRange } from '@/lib/school-days';
import { Prisma } from '@prisma/client';

const RECENT = 20;

// One square per lesson, like the marks in a paper register.
const AttendanceSummary = async ({
  where,
  title = 'Attendance',
}: {
  where: Prisma.AttendanceWhereInput;
  title?: string;
}) => {
  const thisYear = {
    ...where,
    date: periodRange('this_year'),
  };
  const [total, present, recent] = await Promise.all([
    prisma.attendance.count({ where: thisYear }),
    prisma.attendance.count({ where: { ...thisYear, present: true } }),
    prisma.attendance.findMany({
      where: thisYear,
      orderBy: { date: 'desc' },
      take: RECENT,
      select: { id: true, present: true },
    }),
  ]);

  return (
    <Panel title={title}>
      {total === 0 ? (
        <EmptyNote>No attendance taken this year yet.</EmptyNote>
      ) : (
        <>
          <p className="mb-4 text-[13px] text-muted">
            <span className="mr-2 text-3xl font-semibold tracking-tight text-ink">
              {Math.round((present / total) * 100)}%
            </span>
            present, {total - present} missed of {total} this year
          </p>
          <div
            className="flex gap-1"
            role="img"
            aria-label={`Last ${recent.length} records, ${recent.filter((r) => !r.present).length} absent`}
          >
            {recent.reverse().map((record) => (
              <span
                key={record.id}
                className={`h-6 max-w-6 flex-1 rounded ${record.present ? 'bg-pine-tint' : 'bg-brick'}`}
              />
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">
            Latest {recent.length}, newest on the right. Red is absent.
          </p>
        </>
      )}
    </Panel>
  );
};

export default AttendanceSummary;
