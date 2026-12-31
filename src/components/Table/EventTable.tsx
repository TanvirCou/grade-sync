import DataTable from '@/components/ui/DataTable';
import { formatDate, formatTime } from '@/lib/utils';
import DeleteModal from '../Form/DeleteModal';
import UpdateModal from '../Form/UpdateModal';
import { Class, Event } from '@prisma/client';

type EventType = Event & { class: Class | null };

type ClassProps = { name: string; id: number };

type EventTableProps = {
  data: EventType[];
  role?: string;
  classes?: ClassProps[];
};

const EventTable = ({ data, role, classes }: EventTableProps) => {
  return (
    <DataTable
      rows={data}
      empty="No events found."
      columns={[
        { header: 'Event', cell: (i) => i.title },
        { header: 'Class', cell: (i) => i.class?.name ?? 'All classes' },
        { header: 'Date', cell: (i) => formatDate(i.startTime) },
        {
          header: 'Time',
          cell: (i) => `${formatTime(i.startTime)} to ${formatTime(i.endTime)}`,
        },
      ]}
      actions={
        role === 'admin'
          ? (i: EventType) => (
              <>
                {' '}
                <UpdateModal table="event" data={i} classes={classes} />
                <DeleteModal table="event" id={i.id} />
              </>
            )
          : undefined
      }
    />
  );
};

export default EventTable;
