import DataTable from '@/components/ui/DataTable';
import { formatDate } from '@/lib/utils';
import DeleteModal from '../Form/DeleteModal';
import UpdateModal from '../Form/UpdateModal';
import { Result } from '@prisma/client';

type ResultType = Result & { student: { name: string } } & {
  exam: {
    id: number;
    title: string;
    startTime: Date;
    lesson: { class: { name: string }; teacher: { name: string } };
  } | null;
} & {
  assignment: {
    id: number;
    title: string;
    startDate: Date;
    lesson: { class: { name: string }; teacher: { name: string } };
  } | null;
};

type ExamProps = {
  id: number;
  title: string;
};

type AssignmentProps = {
  id: number;
  title: string;
};

type ResultTableProps = {
  data: ResultType[];
  role?: string;
  exams?: ExamProps[];
  assignments?: AssignmentProps[];
};

const ResultTable = ({ data, role, exams, assignments }: ResultTableProps) => {
  return (
    <DataTable
      rows={data}
      empty="No results found."
      columns={[
        { header: 'Student', cell: (i) => i.student.name },
        {
          header: 'For',
          cell: (i) => i.exam?.title ?? i.assignment?.title ?? 'Removed',
        },
        {
          header: 'Class',
          cell: (i) => (i.exam ?? i.assignment)?.lesson.class.name ?? '-',
        },
        {
          header: 'Teacher',
          cell: (i) => (i.exam ?? i.assignment)?.lesson.teacher.name ?? '-',
        },
        {
          header: 'Date',
          cell: (i) => {
            const date = i.exam?.startTime ?? i.assignment?.startDate;
            return date ? formatDate(date) : '-';
          },
        },
        {
          header: 'Score',
          cell: (i) => <span className="font-semibold">{i.score}</span>,
        },
      ]}
      actions={
        role === 'admin' || role === 'teacher'
          ? (i: ResultType) => (
              <>
                {' '}
                <UpdateModal
                  table="result"
                  data={i}
                  exams={exams}
                  assignments={assignments}
                />
                <DeleteModal table="result" id={i.id} />
              </>
            )
          : undefined
      }
    />
  );
};

export default ResultTable;
