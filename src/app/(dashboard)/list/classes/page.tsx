import ListPage from '@/components/ui/ListPage';
import CreateModal from '@/components/Form/CreateModal';
import ClassTable from '@/components/Table/ClassTable';
import { pageFrom } from '@/lib/list-params';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import { Prisma } from '@prisma/client';
import { Metadata } from 'next';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Classes',
  description: 'This is a school management webapp',
};

const ListPageOfClasses = async (props: { searchParams: SearchParams }) => {
  const { role } = await requirePage('/list/classes');

  const searchParams = await props.searchParams;
  const { page, ...queryParams } = searchParams;

  const p = pageFrom(page);

  const query: Prisma.ClassWhereInput = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case 'supervisorId':
            query.supervisorId = value;
            break;
          case 'search':
            query.name = { contains: value, mode: 'insensitive' };
            break;
          default:
            break;
        }
      }
    }
  }

  const [classes, totalCount] = await prisma.$transaction([
    prisma.class.findMany({
      where: query,
      include: {
        supervisor: true,
      },
      orderBy: { id: 'desc' },
      take: 10,
      skip: 10 * (p - 1),
    }),
    prisma.class.count({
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

  const classGrades = await prisma.grade.findMany({
    select: {
      id: true,
      level: true,
    },
  });

  return (
    <ListPage
      title="Classes"
      searchLabel="Search by class"
      count={totalCount}
      page={p}
      create={
        role === 'admin' && (
          <CreateModal
            table="class"
            teachersData={teachersData}
            classGrades={classGrades}
          />
        )
      }
    >
      <ClassTable
        data={classes}
        role={role}
        teachersData={teachersData}
        classGrades={classGrades}
      />
    </ListPage>
  );
};

export default ListPageOfClasses;
