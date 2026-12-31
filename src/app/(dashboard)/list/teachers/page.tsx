import ListPage from '@/components/ui/ListPage';
import CreateModal from '@/components/Form/CreateModal';
import TeacherTable from '@/components/Table/TeacherTable';
import { idFrom, pageFrom } from '@/lib/list-params';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import { Prisma } from '@prisma/client';
import { Metadata } from 'next';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Teachers',
  description: 'This is a school management webapp',
};

const ListPageOfTeachers = async (props: { searchParams: SearchParams }) => {
  const { role } = await requirePage('/list/teachers');

  const searchParams = await props.searchParams;
  const { page, ...queryParams } = searchParams;

  const p = pageFrom(page);

  // const teachers = await prisma.teacher.findMany({
  //   include: {
  //     subjects: true,
  //     classes: true
  //   },
  //   take: 10,
  //   skip: 10 * (p - 1)
  // });

  // const totalCount = await prisma.teacher.count();
  const query: Prisma.TeacherWhereInput = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case 'classId':
            query.lessons = {
              some: { classId: idFrom(value) },
            };
            break;
          case 'search':
            query.name = { contains: value, mode: 'insensitive' };
        }
      }
    }
  }

  const [teachers, totalCount] = await prisma.$transaction([
    prisma.teacher.findMany({
      where: query,
      include: {
        subjects: true,
        classes: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      skip: 10 * (p - 1),
    }),
    prisma.teacher.count({
      where: query,
    }),
  ]);

  const subjects = await prisma.subject.findMany({
    select: {
      id: true,
      name: true,
    },
  });

  return (
    <ListPage
      title="Teachers"
      searchLabel="Search by name"
      count={totalCount}
      page={p}
      create={
        role === 'admin' && <CreateModal table="teacher" subjects={subjects} />
      }
    >
      <TeacherTable data={teachers} role={role} subjects={subjects} />
    </ListPage>
  );
};

export default ListPageOfTeachers;
