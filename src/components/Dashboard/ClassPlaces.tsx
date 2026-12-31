import Panel from '@/components/ui/Panel';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';

const ClassPlaces = async () => {
  const [classes, bySex] = await Promise.all([
    prisma.class.findMany({
      select: {
        id: true,
        name: true,
        capacity: true,
        _count: { select: { students: true } },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.student.groupBy({ by: ['sex'], _count: true }),
  ]);

  const girls = bySex.find((row) => row.sex === 'FEMALE')?._count ?? 0;
  const boys = bySex.find((row) => row.sex === 'MALE')?._count ?? 0;

  return (
    <Panel
      title="Class places"
      action={
        <Link href="/list/classes" className="text-link">
          All classes
        </Link>
      }
    >
      <ul className="flex flex-col gap-3">
        {classes.map((item) => {
          const students = item._count.students;
          const full = students >= item.capacity;
          return (
            <li key={item.id} className="flex items-center gap-3 text-[13px]">
              <span className="w-12 shrink-0 truncate font-medium">
                {item.name}
              </span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-page">
                <span
                  className={`block h-full rounded-full ${full ? 'bg-brick' : 'bg-sky'}`}
                  style={{
                    width: `${Math.min((students / item.capacity) * 100, 100)}%`,
                  }}
                />
              </span>
              <span className="w-16 shrink-0 text-right text-muted">
                {full ? 'Full' : `${students} of ${item.capacity}`}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-5 border-t border-line pt-4 text-[13px] text-muted">
        {girls} girls and {boys} boys enrolled.
      </p>
    </Panel>
  );
};

export default ClassPlaces;
