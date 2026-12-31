import DataTable from '@/components/ui/DataTable';
import SubjectChip from '@/components/ui/SubjectChip';
import { formatDate, fullName } from '@/lib/utils';
import DeleteModal from '../Form/DeleteModal';
import UpdateModal from '../Form/UpdateModal';
import { Assignment } from '@prisma/client';

type AssignmentType = Assignment & {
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

type AssignmentTableProps = {
  data: AssignmentType[];
  role?: string;
  lessons?: LessonsProps[];
};

const AssignmentTable = ({ data, role, lessons }: AssignmentTableProps) => {
  return (
    <DataTable
      rows={data}
      empty="No assignments found."
      columns={[
        { header: 'Assignment', cell: (i) => i.title },
        {
          header: 'Subject',
          cell: (i) => <SubjectChip name={i.lesson.subject.name} />,
        },
        { header: 'Class', cell: (i) => i.lesson.class.name },
        { header: 'Teacher', cell: (i) => fullName(i.lesson.teacher) },
        { header: 'Due', cell: (i) => formatDate(i.dueDate) },
      ]}
      actions={
        role === 'admin' || role === 'teacher'
          ? (i: AssignmentType) => (
              <>
                {' '}
                <UpdateModal table="assignment" data={i} lessons={lessons} />
                <DeleteModal table="assignment" id={i.id} />
              </>
            )
          : undefined
      }
    />
  );
};

export default AssignmentTable;
