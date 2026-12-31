import EventCalendar from '@/components/Calendar/EventCalendar';
import Panel from '@/components/ui/Panel';
import { schoolToday } from '@/lib/school-days';
import Link from 'next/link';
import EventList from './EventList';

const EventContainer = ({ dateParams }: { dateParams: string | undefined }) => {
  // The calendar puts the chosen day in the address as 2026-12-31.
  const valid =
    /^\d{4}-\d{2}-\d{2}$/.test(dateParams ?? '') &&
    !isNaN(Date.parse(dateParams!));
  const day = valid ? dateParams! : schoolToday();

  return (
    <Panel
      title="Events"
      action={
        <Link href="/list/events" className="text-link">
          See all
        </Link>
      }
    >
      <EventCalendar day={day} />
      <EventList day={day} />
    </Panel>
  );
};

export default EventContainer;
