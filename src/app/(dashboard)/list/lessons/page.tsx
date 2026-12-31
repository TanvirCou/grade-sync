import ListPage from '@/components/ui/ListPage';
import CreateModal from '@/components/Form/CreateModal';
import LessonTable from '@/components/Table/LessonTable';
import { idFrom, pageFrom } from '@/lib/list-params';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import { Prisma } from '@prisma/client';
import { Metadata } from 'next';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Lessons',
  description: 'This is a school management webapp',
};

const ListPageOfLessons = async (props: { searchParams: SearchParams }) => {
  const { role } = await requirePage('/list/lessons');

  const searchParams = await props.searchParams;
  const { page, ...queryParams } = searchParams;

  const p = pageFrom(page);

  const query: Prisma.LessonWhereInput = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case 'classId':
            query.classId = idFrom(value);
            break;
          case 'teacherId':
            query.teacherId = value;
            break;
          case 'search':
            query.OR = [
              { subject: { name: { contains: value, mode: 'insensitive' } } },
              { teacher: { name: { contains: value, mode: 'insensitive' } } },
            ];
            break;
          default:
            break;
        }
      }
    }
  }

  const [lessons, totalCount] = await prisma.$transaction([
    prisma.lesson.findMany({
      where: query,
      include: {
        teacher: { select: { name: true, surname: true } },
        class: { select: { name: true } },
        subject: { select: { name: true } },
      },
      orderBy: { id: 'desc' },
      take: 10,
      skip: 10 * (p - 1),
    }),
    prisma.lesson.count({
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

  const classes = await prisma.class.findMany({
    select: {
      id: true,
      name: true,
    },
  });

  const subjects = await prisma.subject.findMany({
    select: {
      id: true,
      name: true,
    },
  });

  return (
    <ListPage
      title="Lessons"
      searchLabel="Search by subject or teacher"
      count={totalCount}
      page={p}
      create={
        role === 'admin' && (
          <CreateModal
            table="lesson"
            teachersData={teachersData}
            classes={classes}
            subjects={subjects}
          />
        )
      }
    >
      <LessonTable
        data={lessons}
        role={role}
        teachersData={teachersData}
        classes={classes}
        subjects={subjects}
      />
    </ListPage>
  );
};

export default ListPageOfLessons;
