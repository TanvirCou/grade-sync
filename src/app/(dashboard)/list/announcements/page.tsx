import ListPage from '@/components/ui/ListPage';
import CreateModal from '@/components/Form/CreateModal';
import AnnouncementTable from '@/components/Table/AnnouncementTable';
import { pageFrom } from '@/lib/list-params';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import { Prisma } from '@prisma/client';
import { Metadata } from 'next';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Announcements',
  description: 'This is a school management webapp',
};

const ListPageOfAnnouncements = async (props: {
  searchParams: SearchParams;
}) => {
  const { id: currentUserId, role } = await requirePage('/list/announcements');

  const searchParams = await props.searchParams;
  const { page, ...queryParams } = searchParams;

  const p = pageFrom(page);

  const query: Prisma.AnnouncementWhereInput = {};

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

  const [announcements, totalCount] = await prisma.$transaction([
    prisma.announcement.findMany({
      where: query,
      include: {
        class: true,
      },
      orderBy: { id: 'desc' },
      take: 10,
      skip: 10 * (p - 1),
    }),
    prisma.announcement.count({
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
      title="Announcements"
      searchLabel="Search by title"
      count={totalCount}
      page={p}
      create={
        role === 'admin' && (
          <CreateModal table="announcement" classes={classes} />
        )
      }
    >
      <AnnouncementTable data={announcements} role={role} classes={classes} />
    </ListPage>
  );
};

export default ListPageOfAnnouncements;
