import DataTable from '@/components/ui/DataTable';
import { fullName } from '@/lib/utils';
import DeleteModal from '../Form/DeleteModal';
import UpdateModal from '../Form/UpdateModal';
import { Class, Teacher } from '@prisma/client';

type ClassType = Class & { supervisor: Teacher | null };

type TeachersDataProps = {
  name: string;
  id: string;
  surname: string;
};

type ClassGradesProps = {
  id: number;
  level: number;
};

type ClassTableProps = {
  data: ClassType[];
  role?: string;
  teachersData: TeachersDataProps[];
  classGrades: ClassGradesProps[];
};

const ClassTable = ({
  data,
  role,
  teachersData,
  classGrades,
}: ClassTableProps) => {
  return (
    <DataTable
      rows={data}
      empty="No classes found."
      columns={[
        { header: 'Class', cell: (i) => i.name },
        { header: 'Grade', cell: (i) => i.name[0] },
        { header: 'Capacity', cell: (i) => i.capacity },
        {
          header: 'Supervisor',
          cell: (i) => (i.supervisor ? fullName(i.supervisor) : 'None'),
        },
      ]}
      actions={
        role === 'admin'
          ? (i: ClassType) => (
              <>
                {' '}
                <UpdateModal
                  table="class"
                  data={i}
                  teachersData={teachersData}
                  classGrades={classGrades}
                />
                <DeleteModal table="class" id={i.id} />
              </>
            )
          : undefined
      }
    />
  );
};

export default ClassTable;
