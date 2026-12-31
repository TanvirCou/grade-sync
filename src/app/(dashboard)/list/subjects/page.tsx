import ListPage from '@/components/ui/ListPage';
import CreateModal from '@/components/Form/CreateModal';
import SubjectTable from '@/components/Table/SubjectTable';
import { pageFrom } from '@/lib/list-params';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import { Prisma } from '@prisma/client';
import { Metadata } from 'next';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Subjects',
  description: 'This is a school management webapp',
};

const ListPageOfSubjects = async (props: { searchParams: SearchParams }) => {
  const { role } = await requirePage('/list/subjects');

  const searchParams = await props.searchParams;
  const { page, ...queryParams } = searchParams;

  const p = pageFrom(page);

  const query: Prisma.SubjectWhereInput = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case 'search':
            query.name = { contains: value, mode: 'insensitive' };
            break;
          default:
            break;
        }
      }
    }
  }

  const [subjects, totalCount] = await prisma.$transaction([
    prisma.subject.findMany({
      where: query,
      include: {
        teachers: true,
      },
      orderBy: { id: 'desc' },
      take: 10,
      skip: 10 * (p - 1),
    }),
    prisma.subject.count({
      where: query,
    }),
  ]);

  const teachersData = await prisma.teacher.findMany({
    select: {
      id: true,
      name: true,
      surname: true,
    },
  });

  return (
    <ListPage
      title="Subjects"
      searchLabel="Search by subject"
      count={totalCount}
      page={p}
      create={
        role === 'admin' && (
          <CreateModal table="subject" teachersData={teachersData} />
        )
      }
    >
      <SubjectTable data={subjects} role={role} teachersData={teachersData} />
    </ListPage>
  );
};

export default ListPageOfSubjects;
