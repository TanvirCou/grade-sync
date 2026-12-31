import ListPage from '@/components/ui/ListPage';
import CreateModal from '@/components/Form/CreateModal';
import ParentTable from '@/components/Table/ParentTable';
import { withClerkPhotos } from '@/lib/photos';
import { pageFrom } from '@/lib/list-params';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import { Prisma } from '@prisma/client';
import { Metadata } from 'next';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Parents',
  description: 'This is a school management webapp',
};

const ListPageOfParents = async (props: { searchParams: SearchParams }) => {
  const { role } = await requirePage('/list/parents');

  const searchParams = await props.searchParams;
  const { page, ...queryParams } = searchParams;

  const p = pageFrom(page);

  const query: Prisma.ParentWhereInput = {};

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

  const [parents, totalCount] = await prisma.$transaction([
    prisma.parent.findMany({
      where: query,
      include: {
        students: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      skip: 10 * (p - 1),
    }),
    prisma.parent.count({
      where: query,
    }),
  ]);

  return (
    <ListPage
      title="Parents"
      searchLabel="Search by name"
      count={totalCount}
      page={p}
      create={role === 'admin' && <CreateModal table="parent" />}
    >
      <ParentTable data={await withClerkPhotos(parents)} role={role} />
    </ListPage>
  );
};

export default ListPageOfParents;
