import DataTable from '@/components/ui/DataTable';
import SubjectChip from '@/components/ui/SubjectChip';
import { fullName } from '@/lib/utils';
import DeleteModal from '../Form/DeleteModal';
import UpdateModal from '../Form/UpdateModal';
import { Subject, Teacher } from '@prisma/client';

type SubjectType = Subject & { teachers: Teacher[] };

type TeachersDataProps = {
  name: string;
  id: string;
  surname: string;
};

type SubjectTableProps = {
  data: SubjectType[];
  role?: string;
  teachersData: TeachersDataProps[];
};

const SubjectTable = ({ data, role, teachersData }: SubjectTableProps) => {
  return (
    <DataTable
      rows={data}
      empty="No subjects found."
      columns={[
        { header: 'Subject', cell: (i) => <SubjectChip name={i.name} /> },
        {
          header: 'Teachers',
          cell: (i) => i.teachers.map(fullName).join(', ') || 'None',
        },
      ]}
      actions={
        role === 'admin'
          ? (i: SubjectType) => (
              <>
                {' '}
                <UpdateModal
                  table="subject"
                  data={i}
                  teachersData={teachersData}
                />
                <DeleteModal table="subject" id={i.id} />
              </>
            )
          : undefined
      }
    />
  );
};

export default SubjectTable;
