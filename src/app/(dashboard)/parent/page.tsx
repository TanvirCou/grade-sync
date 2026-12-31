import StudentOverview from '@/components/Dashboard/StudentOverview';
import Avatar from '@/components/ui/Avatar';
import Panel from '@/components/ui/Panel';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import type { Metadata } from 'next';
import Link from 'next/link';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Parent Dashboard',
  description: 'This is a school management webapp',
};

const ParentPage = async (props: { searchParams: SearchParams }) => {
  const { child: childId } = await props.searchParams;
  const { id: userId } = await requirePage('/parent(.*)');

  const children = await prisma.student.findMany({
    where: { parentId: userId },
    select: {
      id: true,
      name: true,
      surname: true,
      img: true,
      classId: true,
      class: { select: { name: true } },
    },
    orderBy: { name: 'asc' },
  });

  // Only this parent's children are in the list, so another id finds nothing.
  const selected =
    children.find((child) => child.id === childId) ?? children[0];

  if (!selected) {
    return (
      <Panel title="No children linked">
        <p className="text-muted">
          Ask the school office to link your children to this account.
        </p>
      </Panel>
    );
  }

  return (
    <>
      {children.length > 1 && (
        <nav aria-label="Children" className="mb-4 flex flex-wrap gap-2">
          {children.map((child) => {
            const active = child.id === selected.id;
            return (
              <Link
                key={child.id}
                href={`/parent?child=${child.id}`}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-xl py-2 pl-2 pr-4 transition-colors ${
                  active ? 'bg-white' : 'hover:bg-white/60'
                }`}
              >
                <Avatar {...child} />
                <span className="leading-tight">
                  <span
                    className={`block ${active ? 'font-semibold' : 'text-muted'}`}
                  >
                    {child.name}
                  </span>
                  <span className="text-xs text-muted">
                    Class {child.class.name}
                  </span>
                </span>
              </Link>
            );
          })}
        </nav>
      )}
      <StudentOverview
        key={selected.id}
        student={selected}
        intro={`${selected.name} in ${selected.class.name}`}
      />
    </>
  );
};

export default ParentPage;
