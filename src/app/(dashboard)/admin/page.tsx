import Announcements from '@/components/Announcements/Announcements';
import ClassPlaces from '@/components/Dashboard/ClassPlaces';
import RiskPanel from '@/components/Dashboard/RiskPanel';
import WeekRegister from '@/components/Dashboard/WeekRegister';
import EventContainer from '@/components/Event/EventContainer';
import { requirePage } from '@/lib/page-access';
import { prisma } from '@/lib/prisma';
import { periodRange, TIME_ZONE } from '@/lib/school-days';
import type { Metadata } from 'next';
import Link from 'next/link';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = {
  title: 'GradeSync | Admin Dashboard',
  description: 'This is a school management webapp',
};

const getHeadline = (marked: number, present: number) => {
  if (marked === 0) return 'No attendance taken yet today';
  const absent = marked - present;
  if (absent === 0) return `Everyone marked today is in school`;
  return `${Math.round((present / marked) * 100)}% present today, ${absent} absent`;
};

const AdminPage = async (props: { searchParams: SearchParams }) => {
  await requirePage('/admin(.*)');

  const { date } = await props.searchParams;

  const takenToday = { date: periodRange('today') };

  const [students, teachers, parents, classes, marked, present] =
    await Promise.all([
      prisma.student.count(),
      prisma.teacher.count(),
      prisma.parent.count(),
      prisma.class.count(),
      prisma.attendance.count({ where: takenToday }),
      prisma.attendance.count({ where: { ...takenToday, present: true } }),
    ]);

  const counts = [
    { label: 'Students', value: students, href: '/list/students' },
    { label: 'Teachers', value: teachers, href: '/list/teachers' },
    { label: 'Parents', value: parents, href: '/list/parents' },
    { label: 'Classes', value: classes, href: '/list/classes' },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <section className="on-dark flex flex-col justify-between gap-8 rounded-2xl bg-brand-deep p-5 text-white sm:p-7 lg:flex-row lg:items-end xl:col-span-3">
        <div>
          <p className="text-[13px] text-white/70">
            {new Date().toLocaleDateString('en-GB', {
              timeZone: TIME_ZONE,
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
          <h1 className="mt-1 max-w-xl text-balance text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
            {getHeadline(marked, present)}
          </h1>
        </div>
        <ul className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
          {counts.map((count) => (
            <li key={count.label}>
              <Link
                href={count.href}
                className="block rounded-lg decoration-white/40 underline-offset-4 hover:underline"
              >
                <span className="block text-2xl font-semibold tracking-tight">
                  {count.value}
                </span>
                <span className="text-[13px] text-white/70">{count.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col gap-4 xl:col-span-2">
        <WeekRegister />
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <ClassPlaces />
          <Announcements />
        </div>
      </div>
      <div className="flex flex-col gap-4 self-start">
        <RiskPanel />
        <EventContainer dateParams={date} />
      </div>
    </div>
  );
};

export default AdminPage;
