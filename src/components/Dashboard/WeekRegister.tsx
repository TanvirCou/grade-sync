import Panel from '@/components/ui/Panel';
import { prisma } from '@/lib/prisma';
import { periodRange } from '@/lib/school-days';
import Link from 'next/link';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

type Tally = { present: number; total: number };

const cellTone = (rate: number) => {
  if (rate >= 95) return 'bg-pine text-white';
  if (rate >= 85) return 'bg-pine-tint text-pine-deep';
  if (rate >= 70) return 'bg-marigold-tint text-marigold-deep';
  return 'bg-brick-tint text-brick-deep';
};

const Cell = ({ tally }: { tally?: Tally }) => {
  if (!tally) {
    return (
      <span className="flex h-10 items-center justify-center rounded-md bg-page text-xs text-muted">
        <span className="sr-only">Not taken</span>
      </span>
    );
  }
  const rate = Math.round((tally.present / tally.total) * 100);
  return (
    <span
      title={`${tally.present} of ${tally.total} present`}
      className={`flex h-10 items-center justify-center rounded-md text-[13px] font-medium ${cellTone(rate)}`}
    >
      {rate}%
    </span>
  );
};

const WeekRegister = async () => {
  const [classes, records] = await Promise.all([
    prisma.class.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.attendance.findMany({
      where: { date: periodRange('this_week') },
      select: {
        date: true,
        present: true,
        student: { select: { classId: true } },
      },
    }),
  ]);

  const tallies = new Map<string, Tally>();
  for (const record of records) {
    const key = `${record.student.classId}-${record.date.getUTCDay() - 1}`;
    const tally = tallies.get(key) ?? { present: 0, total: 0 };
    tally.total += 1;
    if (record.present) tally.present += 1;
    tallies.set(key, tally);
  }

  return (
    <Panel
      title="This week's register"
      action={
        <Link href="/list/attendances" className="text-link">
          All attendance
        </Link>
      }
    >
      <table className="w-full table-fixed border-separate border-spacing-1">
        <caption className="mb-3 text-left text-[13px] text-muted">
          Share of students marked present. Blank means not taken.
        </caption>
        <thead>
          <tr className="text-xs text-muted">
            <th scope="col" className="w-16 text-left font-normal">
              Class
            </th>
            {DAYS.map((day) => (
              <th key={day} scope="col" className="pb-1 font-normal">
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {classes.map((item) => (
            <tr key={item.id}>
              <th scope="row" className="text-left text-[13px] font-medium">
                {item.name}
              </th>
              {DAYS.map((day, index) => (
                <td key={day} className="p-0">
                  <Cell tally={tallies.get(`${item.id}-${index}`)} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
};

export default WeekRegister;
