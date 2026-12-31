import Avatar from '@/components/ui/Avatar';
import DataTable from '@/components/ui/DataTable';
import { fullName } from '@/lib/utils';
import { Class, Student } from '@prisma/client';
import { Eye } from 'lucide-react';
import Link from 'next/link';
import DeleteModal from '../Form/DeleteModal';

type StudentType = Student & { class: Class };

type StudentTableProps = {
  data: StudentType[];
  role?: string;
};

const StudentTable = ({ data, role }: StudentTableProps) => {
  return (
    <DataTable
      rows={data}
      empty="No students found."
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
        { header: 'Class', cell: (i) => i.class.name },
        { header: 'Username', cell: (i) => i.username },
        { header: 'Phone', cell: (i) => i.phone ?? '-' },
        { header: 'Address', cell: (i) => i.address },
      ]}
      actions={
        role === 'admin'
          ? (i: StudentType) => (
              <>
                {' '}
                <Link
                  href={`/list/students/${i.id}`}
                  className="icon-btn"
                  aria-label={`Open ${fullName(i)}`}
                >
                  <Eye size={17} />
                </Link>
                <DeleteModal table="student" id={i.id} />
              </>
            )
          : undefined
      }
    />
  );
};

export default StudentTable;
