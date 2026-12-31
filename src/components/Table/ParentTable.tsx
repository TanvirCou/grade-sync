import Avatar from '@/components/ui/Avatar';
import DataTable from '@/components/ui/DataTable';
import { fullName } from '@/lib/utils';
import { Parent, Student } from '@prisma/client';
import DeleteModal from '../Form/DeleteModal';
import UpdateModal from '../Form/UpdateModal';

type ParentType = Parent & { students: Student[]; img?: string };

type ParentTableProps = {
  data: ParentType[];
  role?: string;
};

const ParentTable = ({ data, role }: ParentTableProps) => {
  return (
    <DataTable
      rows={data}
      empty="No parents found."
      columns={[
        {
          header: 'Name',
          cell: (i) => (
            <div className="flex items-center gap-3">
              <Avatar {...i} />
              <div className="min-w-0">
                <p>{fullName(i)}</p>
                <p className="text-xs font-normal text-muted">
                  {i.email ?? i.username}
                </p>
              </div>
            </div>
          ),
        },
        {
          header: 'Children',
          cell: (i) => i.students.map((s) => s.name).join(', ') || 'None',
        },
        { header: 'Phone', cell: (i) => i.phone },
        { header: 'Address', cell: (i) => i.address },
      ]}
      actions={
        role === 'admin'
          ? (i: ParentType) => (
              <>
                {' '}
                <UpdateModal table="parent" data={i} />
                <DeleteModal table="parent" id={i.id} />
              </>
            )
          : undefined
      }
    />
  );
};

export default ParentTable;
