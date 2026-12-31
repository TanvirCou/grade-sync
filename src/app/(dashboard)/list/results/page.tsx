import ListPage from '@/components/ui/ListPage';
import CreateModal from '@/components/Form/CreateModal';
import ResultTable from '@/components/Table/ResultTable';
import { pageFrom } from '@/lib/list-params';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import { Prisma } from '@prisma/client';
import { Metadata } from 'next';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Results',
  description: 'This is a school management webapp',
};

const ListPageOfResults = async (props: { searchParams: SearchParams }) => {
  const { id: currentUserId, role } = await requirePage('/list/results');

  const searchParams = await props.searchParams;
  const { page, ...queryParams } = searchParams;

  const p = pageFrom(page);

  const query: Prisma.ResultWhereInput = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case 'studentId':
            query.studentId = value;
            break;
          case 'search':
            // Kept apart from the OR that limits teachers to their own lessons.
            query.AND = {
              OR: [
                { exam: { title: { contains: value, mode: 'insensitive' } } },
                {
                  assignment: {
                    title: { contains: value, mode: 'insensitive' },
                  },
                },
                { student: { name: { contains: value, mode: 'insensitive' } } },
              ],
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
      query.OR = [
        { exam: { lesson: { teacherId: currentUserId } } },
        { assignment: { lesson: { teacherId: currentUserId } } },
      ];
      break;
    case 'student':
      query.studentId = currentUserId;
      break;
    case 'parent':
      query.student = { parentId: currentUserId };
      break;
    default:
      break;
  }

  const [results, totalCount] = await prisma.$transaction([
    prisma.result.findMany({
      where: query,
      include: {
        student: { select: { name: true } },
        exam: {
          include: {
            lesson: {
              select: {
                class: { select: { name: true } },
                teacher: { select: { name: true } },
              },
            },
          },
        },
        assignment: {
          include: {
            lesson: {
              select: {
                class: { select: { name: true } },
                teacher: { select: { name: true } },
              },
            },
          },
        },
      },
      orderBy: { id: 'desc' },
      take: 10,
      skip: 10 * (p - 1),
    }),
    prisma.result.count({
      where: query,
    }),
  ]);

  const examRows = await prisma.exam.findMany({
    where: {
      ...(role === 'teacher' ? { lesson: { teacherId: currentUserId } } : {}),
    },
    select: {
      id: true,
      title: true,
      lesson: { select: { class: { select: { name: true } } } },
    },
  });

  const assignmentRows = await prisma.assignment.findMany({
    where: {
      ...(role === 'teacher' ? { lesson: { teacherId: currentUserId } } : {}),
    },
    select: {
      id: true,
      title: true,
      lesson: { select: { class: { select: { name: true } } } },
    },
  });

  // Titles repeat between classes, so the choices name the class too.
  const withClass = (item: (typeof examRows)[number]) => ({
    id: item.id,
    title: `${item.title} (${item.lesson.class.name})`,
  });
  const exams = examRows.map(withClass);
  const assignments = assignmentRows.map(withClass);

  return (
    <ListPage
      title="Results"
      searchLabel="Search by title or student"
      count={totalCount}
      page={p}
      create={
        (role === 'admin' || role === 'teacher') && (
          <CreateModal table="result" exams={exams} assignments={assignments} />
        )
      }
    >
      <ResultTable
        data={results}
        role={role}
        exams={exams}
        assignments={assignments}
      />
    </ListPage>
  );
};

export default ListPageOfResults;
