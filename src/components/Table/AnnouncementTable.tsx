import DataTable from '@/components/ui/DataTable';
import { dayKey, formatDay } from '@/lib/school-days';
import DeleteModal from '../Form/DeleteModal';
import UpdateModal from '../Form/UpdateModal';
import { Announcement, Class } from '@prisma/client';

type AnnouncementType = Announcement & { class: Class | null };

type ClassProps = { name: string; id: number };

type AnnouncementTableProps = {
  data: AnnouncementType[];
  role?: string;
  classes?: ClassProps[];
};

const AnnouncementTable = ({ data, role, classes }: AnnouncementTableProps) => {
  return (
    <DataTable
      rows={data}
      empty="No announcements found."
      columns={[
        { header: 'Title', cell: (i) => i.title },
        { header: 'Class', cell: (i) => i.class?.name ?? 'All classes' },
        { header: 'Date', cell: (i) => formatDay(dayKey(i.date)) },
      ]}
      actions={
        role === 'admin'
          ? (i: AnnouncementType) => (
              <>
                {' '}
                <UpdateModal table="announcement" data={i} classes={classes} />
                <DeleteModal table="announcement" id={i.id} />
              </>
            )
          : undefined
      }
    />
  );
};

export default AnnouncementTable;
