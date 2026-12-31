import DataTable from '@/components/ui/DataTable';
import SubjectChip from '@/components/ui/SubjectChip';
import { formatDate, fullName } from '@/lib/utils';
import DeleteModal from '../Form/DeleteModal';
import UpdateModal from '../Form/UpdateModal';
import { Exam } from '@prisma/client';

type ExamType = Exam & {
  lesson: {
    subject: { name: string };
    teacher: { name: string; surname: string };
    class: { name: string };
  };
};

type LessonsProps = {
  name: string;
  id: number;
};

type ExamTableProps = {
  data: ExamType[];
  role?: string;
  lessons?: LessonsProps[];
};

const ExamTable = ({ data, role, lessons }: ExamTableProps) => {
  return (
    <DataTable
      rows={data}
      empty="No exams found."
      columns={[
        { header: 'Exam', cell: (i) => i.title },
        {
          header: 'Subject',
          cell: (i) => <SubjectChip name={i.lesson.subject.name} />,
        },
        { header: 'Class', cell: (i) => i.lesson.class.name },
        { header: 'Teacher', cell: (i) => fullName(i.lesson.teacher) },
        { header: 'Date', cell: (i) => formatDate(i.startTime) },
      ]}
      actions={
        role === 'admin' || role === 'teacher'
          ? (i: ExamType) => (
              <>
                {' '}
                <UpdateModal table="exam" data={i} lessons={lessons} />
                <DeleteModal table="exam" id={i.id} />
              </>
            )
          : undefined
      }
    />
  );
};

export default ExamTable;
