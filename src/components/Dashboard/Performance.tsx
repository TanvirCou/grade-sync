import Panel, { EmptyNote } from '@/components/ui/Panel';
import { prisma } from '@/lib/prisma';
import { toneFor, toneMark } from '@/lib/tones';
import { Prisma } from '@prisma/client';
import Link from 'next/link';

const source = {
  select: {
    title: true,
    lesson: { select: { subject: { select: { name: true } } } },
  },
};

// The average of all matching results, and the latest five as bars.
const Performance = async ({
  where,
  title = 'Results',
  href = '/list/results',
}: {
  where: Prisma.ResultWhereInput;
  title?: string;
  href?: string;
}) => {
  const [{ _avg, _count }, results] = await Promise.all([
    prisma.result.aggregate({ where, _avg: { score: true }, _count: true }),
    prisma.result.findMany({
      where,
      include: { exam: source, assignment: source },
      orderBy: { id: 'desc' },
      take: 5,
    }),
  ]);

  return (
    <Panel
      title={title}
      action={
        <Link href={href} className="text-link">
          See all
        </Link>
      }
    >
      {_avg.score === null ? (
        <EmptyNote>No results recorded yet.</EmptyNote>
      ) : (
        <>
          <p className="mb-5 text-[13px] text-muted">
            <span className="mr-2 text-3xl font-semibold tracking-tight text-ink">
              {_avg.score.toFixed(1)}
            </span>
            average from {_count} {_count === 1 ? 'result' : 'results'}, out of
            100
          </p>
          <ul className="flex flex-col gap-3">
            {results.map((result) => {
              const from = result.exam ?? result.assignment;
              const subject = from?.lesson.subject.name ?? 'Removed';
              return (
                <li key={result.id}>
                  <div className="mb-1 flex justify-between gap-3 text-[13px]">
                    <span className="truncate">
                      {from ? `${subject}, ${from.title}` : 'Exam removed'}
                    </span>
                    <span className="font-medium">{result.score}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-page">
                    <div
                      className={`h-full rounded-full ${toneMark[toneFor(subject)]}`}
                      style={{
                        width: `${Math.min(Math.max(result.score, 0), 100)}%`,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Panel>
  );
};

export default Performance;
