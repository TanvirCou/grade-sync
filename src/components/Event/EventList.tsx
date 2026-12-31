import { EmptyNote } from '@/components/ui/Panel';
import { prisma } from '@/lib/prisma';
import { addDays, atSchoolTime, formatDay } from '@/lib/school-days';
import { formatTime } from '@/lib/utils';

const EventList = async ({ day }: { day: string }) => {
  const events = await prisma.event.findMany({
    where: {
      startTime: { gte: atSchoolTime(day), lt: atSchoolTime(addDays(day, 1)) },
    },
    orderBy: { startTime: 'asc' },
  });

  return (
    <div className="mt-4 border-t border-line pt-4">
      <h3 className="text-[13px] font-medium">{formatDay(day)}</h3>
      {events.length === 0 ? (
        <EmptyNote>No events on this day.</EmptyNote>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {events.map((event) => (
            <li key={event.id} className="flex gap-3">
              <time
                dateTime={event.startTime.toISOString()}
                className="w-11 shrink-0 text-[13px] font-medium text-brand"
              >
                {formatTime(event.startTime)}
              </time>
              <div>
                <p className="font-medium">{event.title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
                  {event.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default EventList;
