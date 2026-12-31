import ListPage from '@/components/ui/ListPage';
import CreateModal from '@/components/Form/CreateModal';
import AttendanceTable from '@/components/Table/AttendanceTable';
import { pageFrom } from '@/lib/list-params';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import { Prisma } from '@prisma/client';
import { Metadata } from 'next';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Attendances',
  description: 'This is a school management webapp',
};

const ListPageOfAttendances = async (props: { searchParams: SearchParams }) => {
  const { id: currentUserId, role } = await requirePage('/list/attendances');

  const searchParams = await props.searchParams;
  const { page, ...queryParams } = searchParams;

  const p = pageFrom(page);

  const query: Prisma.AttendanceWhereInput = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case 'search':
            query.OR = [
              { studentId: { contains: value, mode: 'insensitive' } },
              {
                student: { name: { contains: value, mode: 'insensitive' } },
              },
            ];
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
      query.lesson = { teacherId: currentUserId };
      break;
    case 'student':
      query.student = { id: currentUserId };
      break;
    case 'parent':
      query.student = { parentId: currentUserId };
      break;
    default:
      break;
  }

  const [attendances, totalCount] = await prisma.$transaction([
    prisma.attendance.findMany({
      where: query,
      include: {
        lesson: { select: { id: true, name: true } },
        student: { select: { id: true, name: true } },
      },
      orderBy: { id: 'desc' },
      take: 10,
      skip: 10 * (p - 1),
    }),
    prisma.attendance.count({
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
      title="Attendance"
      searchLabel="Search by student"
      count={totalCount}
      page={p}
      create={
        (role === 'admin' || role === 'teacher') && (
          <CreateModal table="attendance" lessons={lessons} />
        )
      }
    >
      <AttendanceTable data={attendances} role={role} lessons={lessons} />
    </ListPage>
  );
};

export default ListPageOfAttendances;
