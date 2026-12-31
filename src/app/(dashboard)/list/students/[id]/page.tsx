import AttendanceSummary from '@/components/Dashboard/AttendanceSummary';
import Performance from '@/components/Dashboard/Performance';
import WeekGrid from '@/components/Schedule/WeekGrid';
import Avatar from '@/components/ui/Avatar';
import Panel from '@/components/ui/Panel';
import { getWeekLessons } from '@/lib/schedule';
import { dayKey, formatDay } from '@/lib/school-days';
import { fullName } from '@/lib/utils';
import UpdateModal from '@/components/Form/UpdateModal';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

type Params = Promise<{ id: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  await requirePage('/list/students/(.*)');
  const { id } = await params;

  const studentData = await prisma.student.findUnique({
    where: { id },
  });

  return {
    title: `GradeSync | ${studentData?.name}`,
  };
}

const SingleStudentPage = async ({ params }: { params: Params }) => {
  const { id } = await params;

  const { role } = await requirePage('/list/students/(.*)');

  const studentData = await prisma.student.findUnique({
    where: { id },
    include: {
      class: {
        include: {
          _count: {
            select: { lessons: true },
          },
        },
      },
    },
  });

  const studentGrades = await prisma.grade.findMany({
    select: { id: true, level: true },
  });

  const studentClasses = await prisma.class.findMany({
    include: { _count: { select: { students: true } } },
  });

  if (!studentData) {
    return notFound();
  }

  const lessons = await getWeekLessons({ classId: studentData.class.id });
  const facts = [
    { label: 'Class', value: studentData.class.name },
    { label: 'Lessons a week', value: studentData.class._count.lessons },
    { label: 'Birthday', value: formatDay(dayKey(studentData.birthday)) },
    { label: 'Blood type', value: studentData.bloodType },
    { label: 'Email', value: studentData.email ?? 'Not given' },
    { label: 'Phone', value: studentData.phone ?? 'Not given' },
  ];
  const links = [
    {
      label: 'Teachers',
      href: `/list/teachers?classId=${studentData.class.id}`,
    },
    { label: 'Lessons', href: `/list/lessons?classId=${studentData.class.id}` },
    { label: 'Exams', href: `/list/exams?classId=${studentData.class.id}` },
    {
      label: 'Assignments',
      href: `/list/assignments?classId=${studentData.class.id}`,
    },
    { label: 'Results', href: `/list/results?studentId=${studentData.id}` },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <section className="panel xl:col-span-3">
        <div className="flex flex-wrap items-center gap-5">
          <Avatar {...studentData} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              {fullName(studentData)}
            </h1>
            <p className="text-muted">{studentData.username}</p>
          </div>
          {role === 'admin' && (
            <UpdateModal
              table="student"
              data={studentData}
              studentGrades={studentGrades}
              studentClasses={studentClasses}
            />
          )}
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 md:grid-cols-3 xl:grid-cols-6">
          {facts.map((fact) => (
            <div key={fact.label} className="min-w-0">
              <dt className="text-xs text-muted">{fact.label}</dt>
              <dd className="mt-0.5 break-words font-medium">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Panel title="The week" className="self-start xl:col-span-2">
        <WeekGrid lessons={lessons} detail="teacher" />
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Go to">
          <ul className="flex flex-wrap gap-2">
            {links.map((link) => (
              <li key={link.label}>
                <Link href={link.href} className="btn btn-quiet h-9 px-3">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <AttendanceSummary where={{ studentId: studentData.id }} />
        <Performance
          where={{ studentId: studentData.id }}
          href={`/list/results?studentId=${studentData.id}`}
        />
      </div>
    </div>
  );
};

export default SingleStudentPage;
