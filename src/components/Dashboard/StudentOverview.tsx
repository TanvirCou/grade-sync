import Announcements from '@/components/Announcements/Announcements';
import DayLine from '@/components/Schedule/DayLine';
import WeekGrid from '@/components/Schedule/WeekGrid';
import Panel from '@/components/ui/Panel';
import { getWeekLessons } from '@/lib/schedule';
import AttendanceSummary from './AttendanceSummary';
import ComingUp from './ComingUp';
import Performance from './Performance';
import TeacherComments from './TeacherComments';

// Everything about one student. Used by the student and by their parent.
const StudentOverview = async ({
  student,
  intro,
}: {
  student: { id: string; classId: number };
  intro: string;
}) => {
  const lessons = await getWeekLessons({ classId: student.classId });

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <div className="xl:col-span-3">
        <DayLine lessons={lessons} detail="teacher" intro={intro} />
      </div>

      <div className="flex flex-col gap-4 xl:col-span-2">
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <AttendanceSummary where={{ studentId: student.id }} />
          <ComingUp lesson={{ classId: student.classId }} />
        </div>
        <Panel title="The week">
          <WeekGrid lessons={lessons} detail="teacher" />
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <TeacherComments studentId={student.id} />
        <Performance where={{ studentId: student.id }} />
        <Announcements />
      </div>
    </div>
  );
};

export default StudentOverview;
