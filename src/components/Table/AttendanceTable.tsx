import DataTable from '@/components/ui/DataTable';
import { dayKey, formatDay } from '@/lib/school-days';
import DeleteModal from '../Form/DeleteModal';
import UpdateModal from '../Form/UpdateModal';
import { Attendance } from '@prisma/client';

type AttendanceType = Attendance & { lesson: { id: number; name: string } } & {
  student: { id: string; name: string };
};

type LessonsProps = {
  name: string;
  id: number;
};

type AttendanceTableProps = {
  data: AttendanceType[];
  role?: string;
  lessons?: LessonsProps[];
};

const AttendanceTable = ({ data, role, lessons }: AttendanceTableProps) => {
  return (
    <DataTable
      rows={data}
      empty="No attendance records found."
      columns={[
        { header: 'Student', cell: (i) => i.student.name },
        { header: 'Lesson', cell: (i) => i.lesson.name },
        { header: 'Date', cell: (i) => formatDay(dayKey(i.date)) },
        {
          header: 'Status',
          cell: (i) => (
            <span
              className={`chip ${i.present ? 'bg-pine-tint text-pine-deep' : 'bg-brick-tint text-brick-deep'}`}
            >
              {i.present ? 'Present' : 'Absent'}
            </span>
          ),
        },
      ]}
      actions={
        role === 'admin' || role === 'teacher'
          ? (i: AttendanceType) => (
              <>
                {' '}
                <UpdateModal table="attendance" data={i} lessons={lessons} />
                <DeleteModal table="attendance" id={i.id} />
              </>
            )
          : undefined
      }
    />
  );
};

export default AttendanceTable;
