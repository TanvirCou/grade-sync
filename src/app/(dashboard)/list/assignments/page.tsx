import ListPage from '@/components/ui/ListPage';
import CreateModal from '@/components/Form/CreateModal';
import AssignmentTable from '@/components/Table/AssignmentTable';
import { idFrom, pageFrom } from '@/lib/list-params';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import { Prisma } from '@prisma/client';
import { Metadata } from 'next';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Assignments',
  description: 'This is a school management webapp',
};

const ListPageOfAssignments = async (props: { searchParams: SearchParams }) => {
  const { id: currentUserId, role } = await requirePage('/list/assignments');

  const searchParams = await props.searchParams;
  const { page, ...queryParams } = searchParams;

  const p = pageFrom(page);

  const query: Prisma.AssignmentWhereInput = {};

  query.lesson = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case 'classId':
            query.lesson.classId = idFrom(value);
            break;
          case 'teacherId':
            query.lesson.teacherId = value;
            break;
          case 'search':
            query.lesson.subject = {
              name: { contains: value, mode: 'insensitive' },
            };
            break;
          default:
            break;
        }
      }
    }
  }

  switch (role) {
    case 'admin':
      break;
    case 'teacher':
      query.lesson.teacherId = currentUserId;
      break;
    case 'student':
      query.lesson.class = { students: { some: { id: currentUserId } } };
      break;
    case 'parent':
      query.lesson.class = { students: { some: { parentId: currentUserId } } };
      break;
    default:
      break;
  }

  const [assignments, totalCount] = await prisma.$transaction([
    prisma.assignment.findMany({
      where: query,
      include: {
        lesson: {
          select: {
            teacher: { select: { name: true, surname: true } },
            class: { select: { name: true } },
            subject: { select: { name: true } },
          },
        },
      },
      orderBy: { id: 'desc' },
      take: 10,
      skip: 10 * (p - 1),
    }),
    prisma.assignment.count({
      where: query,
    }),
  ]);

  const lessonRows = await prisma.lesson.findMany({
    where: {
      ...(role === 'teacher' ? { teacherId: currentUserId } : {}),
    },
    select: { id: true, name: true, class: { select: { name: true } } },
  });
  const lessons = lessonRows.map((lesson) => ({
    id: lesson.id,
    name: `${lesson.name} (${lesson.class.name})`,
  }));

  return (
    <ListPage
      title="Assignments"
      searchLabel="Search by subject"
      count={totalCount}
      page={p}
      create={
        (role === 'admin' || role === 'teacher') && (
          <CreateModal table="assignment" lessons={lessons} />
        )
      }
    >
      <AssignmentTable data={assignments} role={role} lessons={lessons} />
    </ListPage>
  );
};

export default ListPageOfAssignments;
