import Announcements from '@/components/Announcements/Announcements';
import ComingUp from '@/components/Dashboard/ComingUp';
import RiskPanel from '@/components/Dashboard/RiskPanel';
import DayLine from '@/components/Schedule/DayLine';
import WeekGrid from '@/components/Schedule/WeekGrid';
import Panel from '@/components/ui/Panel';
import { getWeekLessons } from '@/lib/schedule';
import { requirePage } from '@/lib/page-access';
import { ClipboardCheck, Trophy } from 'lucide-react';
import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'GradeSync | Teacher Dashboard',
  description: 'This is a school management webapp',
};

const TeacherPage = async () => {
  const { id: teacherId } = await requirePage('/teacher(.*)');
  const lessons = await getWeekLessons({ teacherId });

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <div className="xl:col-span-3">
        <DayLine lessons={lessons} detail="className" />
      </div>

      <Panel title="Your week" className="xl:col-span-2">
        <WeekGrid lessons={lessons} detail="className" />
      </Panel>

      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2">
          <Link href="/list/attendances" className="btn btn-primary">
            <ClipboardCheck size={17} aria-hidden />
            Attendance
          </Link>
          <Link href="/list/results" className="btn btn-quiet">
            <Trophy size={17} aria-hidden />
            Results
          </Link>
        </div>
        <RiskPanel />
        <ComingUp lesson={{ teacherId }} showClass />
        <Announcements />
      </div>
    </div>
  );
};

export default TeacherPage;
