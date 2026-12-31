import DataTable from '@/components/ui/DataTable';
import SubjectChip from '@/components/ui/SubjectChip';
import { fullName } from '@/lib/utils';
import DeleteModal from '../Form/DeleteModal';
import UpdateModal from '../Form/UpdateModal';
import { Lesson } from '@prisma/client';

type LessonType = Lesson & { class: { name: string } } & {
  subject: { name: string };
} & { teacher: { name: string; surname: string } };

type TeachersDataProps = {
  name: string;
  id: string;
  surname: string;
};

type ClassProps = { name: string; id: number };

type SubjectsProps = {
  id: number;
  name: string;
};

type LessonTableProps = {
  data: LessonType[];
  role?: string;
  teachersData?: TeachersDataProps[];
  classes?: ClassProps[];
  subjects?: SubjectsProps[];
};
const LessonTable = ({
  data,
  role,
  teachersData,
  classes,
  subjects,
}: LessonTableProps) => {
  return (
    <DataTable
      rows={data}
      empty="No lessons found."
      columns={[
        { header: 'Lesson', cell: (i) => i.name },
        {
          header: 'Subject',
          cell: (i) => <SubjectChip name={i.subject.name} />,
        },
        { header: 'Class', cell: (i) => i.class.name },
        { header: 'Teacher', cell: (i) => fullName(i.teacher) },
      ]}
      actions={
        role === 'admin'
          ? (i: LessonType) => (
              <>
                {' '}
                <UpdateModal
                  table="lesson"
                  data={i}
                  teachersData={teachersData}
                  classes={classes}
                  subjects={subjects}
                />
                <DeleteModal table="lesson" id={i.id} />
              </>
            )
          : undefined
      }
    />
  );
};

export default LessonTable;
