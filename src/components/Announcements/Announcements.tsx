import Panel, { EmptyNote } from '@/components/ui/Panel';
import { prisma } from '@/lib/prisma';
import { dayKey, formatDay } from '@/lib/school-days';
import { auth } from '@clerk/nextjs/server';
import { Prisma } from '@prisma/client';
import Link from 'next/link';

const Announcements = async () => {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  const currentUserId = sessionClaims?.sub;

  const query: Prisma.AnnouncementWhereInput = {};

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

  const data = await prisma.announcement.findMany({
    where: query,
    take: 3,
    orderBy: { date: 'desc' },
  });

  return (
    <Panel
      title="Announcements"
      action={
        <Link href="/list/announcements" className="text-link">
          See all
        </Link>
      }
    >
      {data.length === 0 ? (
        <EmptyNote>Nothing announced yet.</EmptyNote>
      ) : (
        <ul className="divide-y divide-line">
          {data.map((announcement) => (
            <li key={announcement.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-medium">{announcement.title}</p>
                <time
                  dateTime={announcement.date.toISOString()}
                  className="shrink-0 text-xs text-muted"
                >
                  {formatDay(dayKey(announcement.date))}
                </time>
              </div>
              <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">
                {announcement.description}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
};

export default Announcements;
