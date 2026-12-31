import AttendanceSummary from '@/components/Dashboard/AttendanceSummary';
import Performance from '@/components/Dashboard/Performance';
import WeekGrid from '@/components/Schedule/WeekGrid';
import Avatar from '@/components/ui/Avatar';
import Panel from '@/components/ui/Panel';
import SubjectChip from '@/components/ui/SubjectChip';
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
  await requirePage('/list/teachers/(.*)');
  const { id } = await params;

  const teacherData = await prisma.teacher.findUnique({
    where: { id },
  });

  return {
    title: `GradeSync | ${teacherData?.name}`,
  };
}

const SingleTeacherPage = async ({ params }: { params: Params }) => {
  const { id } = await params;

  const { role } = await requirePage('/list/teachers/(.*)');

  const subjects = await prisma.subject.findMany({
    select: {
      id: true,
      name: true,
    },
  });

  const teacherData = await prisma.teacher.findUnique({
    where: { id },
    include: {
      subjects: true,
      _count: {
        select: {
          subjects: true,
          lessons: true,
          classes: true,
        },
      },
    },
  });

  if (!teacherData) {
    return notFound();
  }

  const lessons = await getWeekLessons({ teacherId: teacherData.id });
  const facts = [
    { label: 'Lessons a week', value: teacherData._count.lessons },
    { label: 'Classes supervised', value: teacherData._count.classes },
    { label: 'Birthday', value: formatDay(dayKey(teacherData.birthday)) },
    { label: 'Blood type', value: teacherData.bloodType },
    { label: 'Email', value: teacherData.email ?? 'Not given' },
    { label: 'Phone', value: teacherData.phone ?? 'Not given' },
  ];
  const links = [
    { label: 'Classes', href: `/list/classes?supervisorId=${teacherData.id}` },
    { label: 'Students', href: `/list/students?teacherId=${teacherData.id}` },
    { label: 'Lessons', href: `/list/lessons?teacherId=${teacherData.id}` },
    {
      label: 'Assignments',
      href: `/list/assignments?teacherId=${teacherData.id}`,
    },
    { label: 'Exams', href: `/list/exams?teacherId=${teacherData.id}` },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <section className="panel xl:col-span-3">
        <div className="flex flex-wrap items-center gap-5">
          <Avatar {...teacherData} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              {fullName(teacherData)}
            </h1>
            <p className="text-muted">{teacherData.username}</p>
            {teacherData.subjects.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {teacherData.subjects.map((subject) => (
                  <SubjectChip key={subject.id} name={subject.name} />
                ))}
              </div>
            )}
          </div>
          {role === 'admin' && (
            <UpdateModal
              table="teacher"
              subjects={subjects}
              data={teacherData}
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
        <WeekGrid lessons={lessons} detail="className" />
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
        <AttendanceSummary
          title="Attendance in their lessons"
          where={{ lesson: { teacherId: teacherData.id } }}
        />
        <Performance
          title="Results they gave"
          where={{
            OR: [
              { exam: { lesson: { teacherId: teacherData.id } } },
              { assignment: { lesson: { teacherId: teacherData.id } } },
            ],
          }}
        />
      </div>
    </div>
  );
};

export default SingleTeacherPage;
