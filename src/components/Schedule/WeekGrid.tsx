'use client';

import type { ScheduledLesson } from '@/lib/schedule';
import { assignLanes } from '@/lib/lanes';
import { toneFill, toneFor } from '@/lib/tones';
import { schoolMinutes, schoolToday } from '@/lib/school-days';
import { formatTime } from '@/lib/utils';
import { useEffect, useState } from 'react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const HOUR_HEIGHT = 64;

// The school's weekday, wherever the visitor is. Monday is 0.
const weekdayOf = (date: Date) => new Date(schoolToday(date)).getUTCDay() - 1;

const WeekGrid = ({
  lessons,
  detail,
}: {
  lessons: ScheduledLesson[];
  detail: 'className' | 'teacher';
}) => {
  // What day it is now is only known in the browser, so draw it there.
  const [today, setToday] = useState<number | null>(null);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const index = weekdayOf(new Date());
    setToday(index);
    if (index >= 0 && index < DAYS.length) setSelected(index);
  }, []);

  if (today === null) return <div className="h-[36rem]" aria-hidden />;

  const schoolLessons = lessons.filter((lesson) => {
    const day = weekdayOf(lesson.start);
    return day >= 0 && day < DAYS.length;
  });

  if (schoolLessons.length === 0) {
    return (
      <p className="py-4 text-[13px] text-muted">
        No lessons on the timetable yet.
      </p>
    );
  }

  const firstHour = Math.min(
    8,
    ...schoolLessons.map((l) => Math.floor(schoolMinutes(l.start) / 60))
  );
  const lastHour = Math.max(
    15,
    ...schoolLessons.map((l) => Math.ceil(schoolMinutes(l.end) / 60))
  );
  const hours = Array.from(
    { length: lastHour - firstHour },
    (_, index) => firstHour + index
  );
  const offset = (date: Date) =>
    (schoolMinutes(date) / 60 - firstHour) * HOUR_HEIGHT;

  return (
    <div>
      <div
        className="mb-3 grid grid-cols-5 gap-1 rounded-lg bg-page p-1 md:hidden"
        role="group"
        aria-label="Day"
      >
        {DAYS.map((day, index) => (
          <button
            key={day}
            type="button"
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
            className={`h-9 rounded-md text-[13px] ${
              selected === index ? 'bg-white font-semibold' : 'text-muted'
            }`}
          >
            {day.slice(0, 3)}
          </button>
        ))}
      </div>

      <div className="flex">
        <div className="w-12 shrink-0 md:pt-9">
          {hours.map((hour) => (
            <p
              key={hour}
              className="text-xs leading-none text-muted"
              style={{ height: HOUR_HEIGHT }}
            >
              {String(hour).padStart(2, '0')}:00
            </p>
          ))}
        </div>

        <div className="grid flex-1 grid-cols-1 md:grid-cols-5 md:gap-1.5">
          {DAYS.map((day, index) => (
            <div
              key={day}
              className={`min-w-0 ${selected === index ? '' : 'hidden md:block'}`}
            >
              <p
                className={`hidden h-9 truncate text-[13px] md:block ${
                  index === today ? 'font-semibold text-brand' : 'text-muted'
                }`}
              >
                {day}
              </p>
              <div
                className={`relative rounded-lg ${index === today ? 'bg-brand-tint/40' : 'bg-page/70'}`}
                style={{
                  height: hours.length * HOUR_HEIGHT,
                  backgroundImage:
                    'linear-gradient(to bottom, #fff 2px, transparent 2px)',
                  backgroundSize: `100% ${HOUR_HEIGHT}px`,
                }}
              >
                {assignLanes(
                  schoolLessons.filter(
                    (lesson) => weekdayOf(lesson.start) === index
                  )
                ).map((lesson) => (
                  <div
                    key={lesson.id}
                    title={`${lesson.subject}, ${lesson[detail]}, ${formatTime(lesson.start)} to ${formatTime(lesson.end)}`}
                    className={`absolute overflow-hidden rounded-md px-2 py-1.5 leading-snug ${toneFill[toneFor(lesson.subject)]}`}
                    style={{
                      top: offset(lesson.start) + 2,
                      height: Math.max(
                        offset(lesson.end) - offset(lesson.start) - 2,
                        24
                      ),
                      left: `${(lesson.lane / lesson.lanes) * 100}%`,
                      width: `calc(${100 / lesson.lanes}% - 2px)`,
                    }}
                  >
                    <p className="truncate text-[13px] font-medium">
                      {lesson.subject}
                    </p>
                    <p className="truncate text-xs">{lesson[detail]}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WeekGrid;
