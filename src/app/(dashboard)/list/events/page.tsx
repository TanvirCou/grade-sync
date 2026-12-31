import ListPage from '@/components/ui/ListPage';
import CreateModal from '@/components/Form/CreateModal';
import EventTable from '@/components/Table/EventTable';
import { pageFrom } from '@/lib/list-params';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import { Prisma } from '@prisma/client';
import { Metadata } from 'next';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Events',
  description: 'This is a school management webapp',
};

const ListPageOfEvents = async (props: { searchParams: SearchParams }) => {
  const { id: currentUserId, role } = await requirePage('/list/events');

  const searchParams = await props.searchParams;
  const { page, ...queryParams } = searchParams;

  const p = pageFrom(page);

  const query: Prisma.EventWhereInput = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case 'search':
            query.title = { contains: value, mode: 'insensitive' };
        }
      }
    }
  }

  switch (role) {
    case 'admin':
      break;

    case 'teacher':
      query.OR = [
        { classId: null },
        { class: { lessons: { some: { teacherId: currentUserId } } } },
      ];
      break;
    case 'student':
      query.OR = [
        { classId: null },
        { class: { students: { some: { id: currentUserId } } } },
      ];
      break;
    case 'parent':
      query.OR = [
        { classId: null },
        { class: { students: { some: { parentId: currentUserId } } } },
      ];
      break;
    default:
      break;
  }

  const [events, totalCount] = await prisma.$transaction([
    prisma.event.findMany({
      where: query,
      include: {
        class: true,
      },
      orderBy: { id: 'desc' },
      take: 10,
      skip: 10 * (p - 1),
    }),
    prisma.event.count({
      where: query,
    }),
  ]);

  const classes = await prisma.class.findMany({
    select: {
      id: true,
      name: true,
    },
  });

  return (
    <ListPage
      title="Events"
      searchLabel="Search by title"
      count={totalCount}
      page={p}
      create={
        role === 'admin' && <CreateModal table="event" classes={classes} />
      }
    >
      <EventTable data={events} role={role} classes={classes} />
    </ListPage>
  );
};

export default ListPageOfEvents;
