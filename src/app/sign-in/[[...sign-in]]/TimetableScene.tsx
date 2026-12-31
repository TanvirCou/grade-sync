'use client';

import { toneFill, type Tone } from '@/lib/tones';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';

export type DemoRole = 'admin' | 'teacher' | 'student' | 'parent';

type Block = {
  day: number;
  start: number;
  length: number;
  subject: string;
  detail: string;
  tone: Tone;
  roles: DemoRole[];
};

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const ROWS = 7;

const TONES: Record<string, Tone> = {
  Mathematics: 'sky',
  Physics: 'plum',
  English: 'marigold',
  History: 'brick',
  Biology: 'pine',
  Art: 'marigold',
};

// "s" marks a lesson of the sample student, "t" one of the sample teacher.
const WEEK: [number, number, number, string, string, string][] = [
  [0, 0, 1, 'Mathematics', '4A', 'st'],
  [0, 1, 2, 'Biology', '2A', ''],
  [0, 3, 1, 'English', '4A', 's'],
  [0, 5, 2, 'Mathematics', '6A', 't'],
  [1, 0, 2, 'Physics', '4A', 's'],
  [1, 2, 1, 'Mathematics', '3A', 't'],
  [1, 4, 1, 'History', '4A', 's'],
  [1, 5, 1, 'Art', '1A', ''],
  [2, 0, 1, 'History', '5A', ''],
  [2, 1, 1, 'Mathematics', '4A', 'st'],
  [2, 3, 2, 'Biology', '4A', 's'],
  [2, 5, 1, 'Mathematics', '5A', 't'],
  [3, 0, 1, 'English', '4A', 's'],
  [3, 1, 2, 'Mathematics', '6A', 't'],
  [3, 4, 1, 'Art', '4A', 's'],
  [3, 5, 2, 'Physics', '6A', ''],
  [4, 0, 2, 'Mathematics', '4A', 'st'],
  [4, 2, 1, 'English', '2A', ''],
  [4, 3, 1, 'Physics', '4A', 's'],
  [4, 5, 1, 'Mathematics', '3A', 't'],
];

const BLOCKS: Block[] = WEEK.map(
  ([day, start, length, subject, className, who]) => ({
    day,
    start,
    length,
    subject,
    detail: `Class ${className}`,
    tone: TONES[subject],
    roles: [
      'admin',
      ...(who.includes('t') ? (['teacher'] as const) : []),
      ...(who.includes('s') ? (['student', 'parent'] as const) : []),
    ],
  })
);

const MOTION_OK = '(prefers-reduced-motion: no-preference)';

// A school week that assembles itself, then shows the part of it that the
// chosen role would see after signing in.
const TimetableScene = ({ role }: { role: DemoRole | null }) => {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .from('[data-column]', {
            scaleY: 0,
            transformOrigin: 'top',
            duration: 0.7,
            stagger: 0.06,
          })
          .from(
            '[data-block]',
            {
              yPercent: -60,
              autoAlpha: 0,
              duration: 0.55,
              stagger: { each: 0.035, from: 'start' },
            },
            0.3
          )
          .fromTo(
            '[data-bell]',
            { top: '0%' },
            { top: '46%', duration: 1.6, ease: 'power2.inOut' },
            0.5
          );
      });
    },
    { scope: root }
  );

  useGSAP(
    () => {
      const instant = !window.matchMedia(MOTION_OK).matches;
      gsap.utils.toArray<HTMLElement>('[data-face]').forEach((face) => {
        const visible = !role || face.dataset.face?.split(' ').includes(role);
        gsap.to(face, {
          opacity: visible ? 1 : 0.13,
          scale: visible ? 1 : 0.95,
          duration: instant ? 0 : 0.45,
          ease: 'power2.out',
          overwrite: true,
        });
      });
    },
    { scope: root, dependencies: [role] }
  );

  return (
    <div ref={root} aria-hidden className="absolute inset-0">
      <div className="grid h-full grid-cols-5 gap-2 pt-8">
        {DAYS.map((day, index) => (
          <div key={day} className="relative min-w-0">
            <p className="absolute -top-8 truncate text-[13px] text-white/60">
              {day}
            </p>
            <div
              data-column
              className="absolute inset-0 rounded-xl bg-white/[0.06]"
            />
            {BLOCKS.filter((block) => block.day === index).map((block) => (
              <div
                key={block.start}
                data-block
                className="absolute inset-x-1 py-0.5"
                style={{
                  top: `${(block.start / ROWS) * 100}%`,
                  height: `${(block.length / ROWS) * 100}%`,
                }}
              >
                <div
                  data-face={block.roles.join(' ')}
                  className={`h-full overflow-hidden rounded-lg px-3 py-2.5 ${toneFill[block.tone]}`}
                >
                  <p className="truncate text-sm font-medium">
                    {block.subject}
                  </p>
                  <p className="truncate text-xs">{block.detail}</p>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 top-8">
        <div
          data-bell
          className="absolute inset-x-0 h-0.5 bg-marigold"
          style={{ top: '46%' }}
        >
          <span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full bg-marigold" />
        </div>
      </div>
    </div>
  );
};

export default TimetableScene;
