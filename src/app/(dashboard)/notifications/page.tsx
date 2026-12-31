import SendAgain from '@/components/Insight/SendAgain';
import DataTable from '@/components/ui/DataTable';
import ListPage from '@/components/ui/ListPage';
import { requirePage } from '@/lib/page-access';
import { pageFrom } from '@/lib/list-params';
import { prisma } from '@/lib/prisma';
import { formatDate, fullName } from '@/lib/utils';
import { NotificationStatus, Prisma } from '@prisma/client';
import type { Metadata } from 'next';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = { title: 'GradeSync | Parent emails' };

const PER_PAGE = 10;

const STATUS: Record<NotificationStatus, { label: string; tone: string }> = {
  SENT: { label: 'Sent', tone: 'bg-pine-tint text-pine-deep' },
  PENDING: { label: 'Waiting', tone: 'bg-marigold-tint text-marigold-deep' },
  FAILED: { label: 'Failed', tone: 'bg-brick-tint text-brick-deep' },
};

const NotificationsPage = async (props: { searchParams: SearchParams }) => {
  await requirePage('/notifications(.*)');

  const { page, search } = await props.searchParams;
  const p = pageFrom(page);
  const where: Prisma.NotificationWhereInput = search
    ? {
        OR: [
          { student: { name: { contains: search, mode: 'insensitive' } } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      }
    : {};

  const [emails, count] = await prisma.$transaction([
    prisma.notification.findMany({
      where,
      include: { student: { select: { name: true, surname: true } } },
      orderBy: { id: 'desc' },
      take: PER_PAGE,
      skip: PER_PAGE * (p - 1),
    }),
    prisma.notification.count({ where }),
  ]);

  return (
    <ListPage
      title="Parent emails"
      searchLabel="Search by student or email"
      count={count}
      page={p}
    >
      <DataTable
        rows={emails}
        empty="No emails yet. Turn them on in Settings."
        columns={[
          { header: 'Subject', cell: (i) => i.subject },
          { header: 'Student', cell: (i) => fullName(i.student) },
          { header: 'To', cell: (i) => i.email ?? 'No address' },
          { header: 'Created', cell: (i) => formatDate(i.createdAt) },
          {
            header: 'Status',
            cell: (i) => (
              <>
                <span className={`chip ${STATUS[i.status].tone}`}>
                  {STATUS[i.status].label}
                </span>
                {i.lastError && (
                  <span className="mt-1 block text-xs text-muted">
                    {i.lastError}
                  </span>
                )}
              </>
            ),
          },
        ]}
        actions={(i) =>
          i.status === 'FAILED' ? <SendAgain id={i.id} /> : null
        }
      />
    </ListPage>
  );
};

export default NotificationsPage;
