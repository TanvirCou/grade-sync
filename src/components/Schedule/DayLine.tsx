'use client';

import type { ScheduledLesson } from '@/lib/schedule';
import { assignLanes } from '@/lib/lanes';
import { toneFill, toneFor } from '@/lib/tones';
import { schoolMinutes, schoolToday, TIME_ZONE } from '@/lib/school-days';
import { formatTime } from '@/lib/utils';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';

const LANE_HEIGHT = 68;

// Days and hours are the school's, wherever the visitor is.
const isSameDay = (a: Date, b: Date) => schoolToday(a) === schoolToday(b);

// Today's lessons, or those of the next school day that has any.
const pickDay = (lessons: ScheduledLesson[], now: Date) => {
  const today = lessons.filter((lesson) => isSameDay(lesson.start, now));
  if (today.length > 0) return { lessons: today, isToday: true };

  const next =
    lessons.find((lesson) => lesson.start > now) ?? lessons[0] ?? null;
  return {
    lessons: next
      ? lessons.filter((lesson) => isSameDay(lesson.start, next.start))
      : [],
    isToday: false,
  };
};

const getHeadline = (
  lessons: ScheduledLesson[],
  isToday: boolean,
  now: Date
) => {
  if (lessons.length === 0) return 'No lessons on the timetable yet';
  if (!isToday) {
    const weekday = lessons[0].start.toLocaleDateString('en-GB', {
      timeZone: TIME_ZONE,
      weekday: 'long',
    });
    return `No lessons today. ${weekday} starts with ${lessons[0].subject}`;
  }

  const current = lessons.find(
    (lesson) => lesson.start <= now && lesson.end > now
  );
  const next = lessons.find((lesson) => lesson.start > now);

  if (current && next) {
    return `${current.subject} until ${formatTime(current.end)}, then ${next.subject}`;
  }
  if (current) {
    return `${current.subject} until ${formatTime(current.end)}, then the day is done`;
  }
  if (next) return `${next.subject} starts at ${formatTime(next.start)}`;
  return 'Lessons are finished for today';
};

const DayLine = ({
  lessons,
  detail,
  intro,
}: {
  lessons: ScheduledLesson[];
  /** What to show under each subject. */
  detail: 'className' | 'teacher';
  intro?: string;
}) => {
  // The clock is only known in the browser, so wait for it before drawing.
  const [now, setNow] = useState<Date | null>(null);
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const ready = now !== null;

  useGSAP(
    () => {
      if (!ready) return;
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .from('[data-lesson]', {
            clipPath: 'inset(0% 100% 0% 0% round 8px)',
            duration: 0.6,
            stagger: 0.07,
            clearProps: 'clipPath',
          })
          .from('[data-now]', { left: '0%', duration: 0.9 }, 0.15);
      });
    },
    { scope: root, dependencies: [ready] }
  );

  if (!now) {
    return (
      <section
        className="min-h-[15rem] rounded-2xl bg-brand-deep"
        aria-hidden
      />
    );
  }

  const { lessons: day, isToday } = pickDay(lessons, now);
  const placed = assignLanes(day);
  const lanes = Math.max(1, ...placed.map((lesson) => lesson.lanes));

  const firstHour = Math.min(
    8,
    ...day.map((l) => Math.floor(schoolMinutes(l.start) / 60))
  );
  const lastHour = Math.max(
    15,
    ...day.map((l) => Math.ceil(schoolMinutes(l.end) / 60))
  );
  const span = (lastHour - firstHour) * 60;
  const position = (date: Date) =>
    ((schoolMinutes(date) - firstHour * 60) / span) * 100;

  const nowPosition = position(now);
  const showNow = isToday && nowPosition >= 0 && nowPosition <= 100;

  // Finished lessons step back but stay readable.
  const lessonColour = (lesson: ScheduledLesson) =>
    isToday && lesson.end <= now
      ? 'bg-white/10 text-white/80'
      : toneFill[toneFor(lesson.subject)];

  return (
    <section
      ref={root}
      className="on-dark rounded-2xl bg-brand-deep p-5 text-white sm:p-7"
    >
      <p className="text-[13px] text-white/70">
        {intro && `${intro}, `}
        {now.toLocaleDateString('en-GB', {
          timeZone: TIME_ZONE,
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}
      </p>
      <h1 className="mt-1 max-w-3xl text-balance text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
        {getHeadline(day, isToday, now)}
      </h1>

      {day.length > 0 && (
        <>
          <ol className="mt-5 flex flex-col gap-1.5 md:hidden">
            {day.map((lesson) => (
              <li
                key={lesson.id}
                data-lesson
                className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 ${lessonColour(lesson)}`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {lesson.subject}
                  </span>
                  <span className="block truncate text-xs">
                    {lesson[detail]}
                  </span>
                </span>
                <span className="shrink-0 text-xs">
                  {formatTime(lesson.start)} to {formatTime(lesson.end)}
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-7 hidden md:block">
            <div className="relative" style={{ height: lanes * LANE_HEIGHT }}>
              {placed.map((lesson) => (
                <div
                  key={lesson.id}
                  data-lesson
                  title={`${lesson.subject}, ${lesson[detail]}, ${formatTime(lesson.start)} to ${formatTime(lesson.end)}`}
                  className={`absolute overflow-hidden rounded-lg px-3 py-2.5 ${lessonColour(lesson)}`}
                  style={{
                    left: `${position(lesson.start)}%`,
                    width: `calc(${position(lesson.end) - position(lesson.start)}% - 4px)`,
                    top: lesson.lane * LANE_HEIGHT,
                    height: LANE_HEIGHT - 6,
                  }}
                >
                  <p className="truncate font-medium">{lesson.subject}</p>
                  <p className="truncate text-xs">{lesson[detail]}</p>
                </div>
              ))}
              {showNow && (
                <div
                  data-now
                  className="absolute -bottom-1 -top-2 w-0.5 bg-marigold"
                  style={{ left: `${nowPosition}%` }}
                >
                  <span className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-marigold" />
                </div>
              )}
            </div>
            <div className="mt-2 flex justify-between text-xs text-white/60">
              {Array.from({ length: lastHour - firstHour + 1 }, (_, index) => (
                <span key={index} className="w-0">
                  <span
                    className={
                      index === lastHour - firstHour
                        ? 'inline-block -translate-x-full'
                        : ''
                    }
                  >
                    {String(firstHour + index).padStart(2, '0')}:00
                  </span>
                </span>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default DayLine;
