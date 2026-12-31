import Avatar from '@/components/ui/Avatar';
import DataTable from '@/components/ui/DataTable';
import SubjectChip from '@/components/ui/SubjectChip';
import { fullName } from '@/lib/utils';
import { Class, Subject, Teacher } from '@prisma/client';
import { Eye } from 'lucide-react';
import Link from 'next/link';
import DeleteModal from '../Form/DeleteModal';

type TeacherType = Teacher & { subjects: Subject[] } & { classes: Class[] };

type subjectsProps = {
  id: number;
  name: string;
};

type TeacherTableProps = {
  data: TeacherType[];
  role?: string;
  subjects?: subjectsProps[];
};

const TeacherTable = ({ data, role }: TeacherTableProps) => {
  return (
    <DataTable
      rows={data}
      empty="No teachers found."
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
          header: 'Subjects',
          cell: (i) => (
            <div className="flex flex-wrap gap-1">
              {i.subjects.map((s) => (
                <SubjectChip key={s.id} name={s.name} />
              ))}
            </div>
          ),
        },
        {
          header: 'Supervises',
          cell: (i) => i.classes.map((c) => c.name).join(', ') || '-',
        },
        { header: 'Phone', cell: (i) => i.phone ?? '-' },
        { header: 'Address', cell: (i) => i.address },
      ]}
      actions={
        role === 'admin'
          ? (i: TeacherType) => (
              <>
                {' '}
                <Link
                  href={`/list/teachers/${i.id}`}
                  className="icon-btn"
                  aria-label={`Open ${fullName(i)}`}
                >
                  <Eye size={17} />
                </Link>
                <DeleteModal table="teacher" id={i.id} />
              </>
            )
          : undefined
      }
    />
  );
};

export default TeacherTable;
