import StudentOverview from '@/components/Dashboard/StudentOverview';
import Panel from '@/components/ui/Panel';
import { prisma } from '@/lib/prisma';
import { requirePage } from '@/lib/page-access';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'GradeSync | Student Dashboard',
  description: 'This is a school management webapp',
};

const StudentPage = async () => {
  const { id: userId } = await requirePage('/student(.*)');

  const student = await prisma.student.findUnique({
    where: { id: userId },
    select: { id: true, classId: true, class: { select: { name: true } } },
  });

  if (!student) {
    return (
      <Panel title="No student record">
        <p className="text-muted">
          Your account is not linked to a student yet. Ask the school office to
          add you.
        </p>
      </Panel>
    );
  }

  return (
    <StudentOverview student={student} intro={`Class ${student.class.name}`} />
  );
};

export default StudentPage;
