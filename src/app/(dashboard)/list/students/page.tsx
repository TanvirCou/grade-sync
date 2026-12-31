import ListPage from '@/components/ui/ListPage';
import CreateModal from '@/components/Form/CreateModal';
import StudentTable from '@/components/Table/StudentTable';
import { pageFrom } from '@/lib/list-params';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import { Prisma } from '@prisma/client';
import { Metadata } from 'next';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Students',
  description: 'This is a school management webapp',
};

const ListPageOfStudents = async (props: { searchParams: SearchParams }) => {
  const { role } = await requirePage('/list/students');

  const searchParams = await props.searchParams;
  const { page, ...queryParams } = searchParams;

  const p = pageFrom(page);

  const query: Prisma.StudentWhereInput = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case 'teacherId':
            query.class = {
              lessons: {
                some: { teacherId: value },
              },
            };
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

  const [students, totalCount] = await prisma.$transaction([
    prisma.student.findMany({
      where: query,
      include: {
        class: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      skip: 10 * (p - 1),
    }),
    prisma.student.count({
      where: query,
    }),
  ]);

  const studentGrades = await prisma.grade.findMany({
    select: { id: true, level: true },
  });

  const studentClasses = await prisma.class.findMany({
    include: { _count: { select: { students: true } } },
  });

  return (
    <ListPage
      title="Students"
      searchLabel="Search by name"
      count={totalCount}
      page={p}
      create={
        role === 'admin' && (
          <CreateModal
            table="student"
            studentGrades={studentGrades}
            studentClasses={studentClasses}
          />
        )
      }
    >
      <StudentTable data={students} role={role} />
    </ListPage>
  );
};

export default ListPageOfStudents;
