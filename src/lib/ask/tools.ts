import { Prisma } from '@prisma/client';
import { z } from 'zod';
import type { AiTool } from '../ai/providers';
import { CurrentUser, Role } from '../auth';
import { ActionError } from '../errors';
import { prisma } from '../prisma';
import { getRiskList } from '../risk';
import {
  absentDays,
  addDays,
  atSchoolTime,
  dayKey,
  formatDay,
  Period,
  periodLabel,
  periodRange,
  PERIODS,
  schoolToday,
} from '../school-days';
import { attendanceScope, readableLessons, resultReadScope } from '../scopes';
import { fullName } from '../utils';

// The AI model never touches the database and never sees what is in it. It
// picks one of these functions and its filters; the server checks the input,
// adds the limits of the signed-in person, and builds the answer itself.

export type Answer = {
  title: string;
  /** What was looked up, so a misread question is easy to notice. */
  detail: string;
  columns: string[];
  rows: (string | number)[][];
  total: number;
  /** Set when the second column is a share out of 100 worth drawing. */
  bars?: boolean;
};

const MAX_ROWS = 50;
const EVERYONE: Role[] = ['admin', 'teacher', 'student', 'parent'];
const STAFF: Role[] = ['admin', 'teacher'];

// Models often send null or "" for a filter they do not need.
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(
    (value) => (value === null || value === '' ? undefined : value),
    schema.optional()
  );

const text = optional(z.string().trim().max(60));
const mark = optional(z.coerce.number().min(0).max(100));
const period = z.enum(PERIODS);

const describe = {
  className: {
    type: 'string',
    description:
      'A class such as "8A", or only a grade number such as "8" for all its classes. Leave out for "my class" or when no class is named.',
  },
  studentName: {
    type: 'string',
    description:
      'The name of one student. Leave out for "me", "my child" or when nobody is named.',
  },
  subject: { type: 'string', description: 'A subject such as "Mathematics".' },
  period: { type: 'string', enum: [...PERIODS] },
};

type Filters = { className?: string; studentName?: string; subject?: string };

const contains = (value: string) => ({
  contains: value,
  mode: 'insensitive' as const,
});

const classFilter = (className: string): Prisma.ClassWhereInput => {
  const name = className.replace(/^(class|grade)\s+/i, '');
  return /^\d+$/.test(name)
    ? { grade: { level: Number(name) } }
    : { name: { equals: name, mode: 'insensitive' } };
};

const studentFilter = ({
  className,
  studentName,
}: Filters): Prisma.StudentWhereInput => ({
  AND: [
    ...(className ? [{ class: classFilter(className) }] : []),
    ...(studentName ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => ({
        OR: [{ name: contains(word) }, { surname: contains(word) }],
      })),
  ],
});

const resultFilter = (
  user: CurrentUser,
  filters: Filters
): Prisma.ResultWhereInput => ({
  AND: [
    resultReadScope(user),
    { student: studentFilter(filters) },
    ...(filters.subject
      ? [
          {
            OR: [
              {
                exam: {
                  lesson: { subject: { name: contains(filters.subject) } },
                },
              },
              {
                assignment: {
                  lesson: { subject: { name: contains(filters.subject) } },
                },
              },
            ],
          },
        ]
      : []),
  ],
});

const sentence = (parts: (string | false | undefined)[]) => {
  const joined = parts.filter(Boolean).join(', ');
  return joined.charAt(0).toUpperCase() + joined.slice(1);
};

const where = ({ className, studentName, subject }: Filters) => [
  subject,
  className && `class ${className.replace(/^(class|grade)\s+/i, '')}`,
  studentName && `student ${studentName}`,
];

const cut = (rows: Answer['rows']) => ({
  rows: rows.slice(0, MAX_ROWS),
  total: rows.length,
});

const student = {
  select: {
    id: true,
    name: true,
    surname: true,
    class: { select: { name: true } },
  },
};
const lesson = {
  select: {
    subject: { select: { name: true } },
    class: { select: { name: true } },
  },
};

const readAttendance = (user: CurrentUser, filters: Filters, when: Period) =>
  prisma.attendance.findMany({
    where: {
      AND: [
        attendanceScope(user),
        { student: studentFilter(filters) },
        { date: periodRange(when) },
      ],
    },
    select: { date: true, present: true, student },
  });

const groupBy = <T>(items: T[], key: (item: T) => string) => {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const name = key(item);
    const group = groups.get(name);
    if (group) group.push(item);
    else groups.set(name, [item]);
  }
  return Array.from(groups.values());
};

const defineTool = <Schema extends z.ZodTypeAny>(tool: {
  roles: Role[];
  description: string;
  properties: Record<string, unknown>;
  required?: string[];
  schema: Schema;
  run: (input: z.output<Schema>, user: CurrentUser) => Promise<Answer>;
}) => tool;

const TOOLS = {
  list_absences: defineTool({
    roles: EVERYONE,
    description:
      'Who was absent, and on how many days, in a period. Use for questions about absence, missed days or who is not in school.',
    properties: {
      ...{ className: describe.className, studentName: describe.studentName },
      period: describe.period,
      minDays: {
        type: 'integer',
        description: 'Only students absent on at least this many days.',
      },
    },
    required: ['period'],
    schema: z.object({
      className: text,
      studentName: text,
      period,
      minDays: optional(z.coerce.number().int().min(0).max(366)),
    }),
    run: async ({ minDays: asked, ...input }, user) => {
      const minDays = Math.max(asked ?? 1, 1);
      const marks = await readAttendance(user, input, input.period);
      const rows = groupBy(marks, (item) => item.student.id)
        .map((items) => ({
          who: items[0].student,
          days: absentDays(items),
        }))
        .filter(({ days }) => days.length >= minDays)
        .sort((a, b) => b.days.length - a.days.length)
        .map(({ who, days }) => [
          fullName(who),
          who.class.name,
          days.length,
          formatDay(days[days.length - 1]),
        ]);
      return {
        title: 'Absent students',
        detail: sentence([
          // Teachers see their own lessons, not the rest of the day.
          user.role === 'teacher'
            ? `absent from all your lessons on ${minDays} or more days`
            : `absent on ${minDays} or more full days`,
          periodLabel(input.period),
          ...where(input),
        ]),
        columns: ['Student', 'Class', 'Days absent', 'Last absent'],
        ...cut(rows),
      };
    },
  }),

  attendance_rate: defineTool({
    roles: EVERYONE,
    description:
      'The percentage of attendance marks that are "present", by class, by day or by student. Use for attendance rates and comparisons.',
    properties: {
      groupBy: { type: 'string', enum: ['class', 'day', 'student'] },
      className: describe.className,
      studentName: describe.studentName,
      period: describe.period,
    },
    required: ['groupBy', 'period'],
    schema: z.object({
      groupBy: z.enum(['class', 'day', 'student']),
      className: text,
      studentName: text,
      period,
    }),
    run: async (input, user) => {
      const marks = await readAttendance(user, input, input.period);
      const by = {
        class: {
          key: (m: (typeof marks)[number]) => m.student.class.name,
          label: (m: (typeof marks)[number]) => m.student.class.name,
        },
        day: {
          key: (m: (typeof marks)[number]) => dayKey(m.date),
          label: (m: (typeof marks)[number]) => formatDay(dayKey(m.date)),
        },
        student: {
          key: (m: (typeof marks)[number]) => m.student.id,
          label: (m: (typeof marks)[number]) => fullName(m.student),
        },
      }[input.groupBy];
      const rows = groupBy(marks, by.key)
        .sort((a, b) =>
          by.key(a[0]).localeCompare(by.key(b[0]), 'en', { numeric: true })
        )
        .map((items) => [
          by.label(items[0]),
          Math.round(
            (items.filter((item) => item.present).length / items.length) * 100
          ),
          items.length,
        ]);
      return {
        title: `Attendance by ${input.groupBy}`,
        detail: sentence([periodLabel(input.period), ...where(input)]),
        columns: [
          input.groupBy.charAt(0).toUpperCase() + input.groupBy.slice(1),
          'Present %',
          'Marks taken',
        ],
        bars: true,
        ...cut(rows),
      };
    },
  }),

  list_results: defineTool({
    roles: EVERYONE,
    description:
      'Single exam and assignment marks out of 100, newest first. Can be limited to marks from or up to a value, for example failing or top marks.',
    properties: {
      className: describe.className,
      studentName: describe.studentName,
      subject: describe.subject,
      minScore: { type: 'number', description: 'Lowest mark to include.' },
      maxScore: {
        type: 'number',
        description:
          'Highest mark to include. For "below 40" use 39; a fail is below 40.',
      },
    },
    schema: z.object({
      className: text,
      studentName: text,
      subject: text,
      minScore: mark,
      maxScore: mark,
    }),
    run: async ({ minScore, maxScore, ...input }, user) => {
      const filter: Prisma.ResultWhereInput = {
        AND: [
          resultFilter(user, input),
          { score: { gte: minScore, lte: maxScore } },
        ],
      };
      const [results, total] = await Promise.all([
        prisma.result.findMany({
          where: filter,
          select: {
            score: true,
            student,
            exam: { select: { title: true, lesson } },
            assignment: { select: { title: true, lesson } },
          },
          orderBy: { id: 'desc' },
          take: MAX_ROWS,
        }),
        prisma.result.count({ where: filter }),
      ]);
      return {
        title: 'Results',
        detail: sentence([
          minScore !== undefined && `marks from ${minScore}`,
          maxScore !== undefined && `marks up to ${maxScore}`,
          ...where(input),
          'newest first',
        ]),
        columns: ['Student', 'Class', 'Subject', 'Title', 'Mark'],
        rows: results.map((result) => {
          const source = result.exam ?? result.assignment;
          return [
            fullName(result.student),
            result.student.class.name,
            source?.lesson.subject.name ?? '-',
            source?.title ?? '-',
            result.score,
          ];
        }),
        total,
      };
    },
  }),

  average_scores: defineTool({
    roles: EVERYONE,
    description:
      'Average marks out of 100 by subject, by class or by student, highest first. Use for "how is ... doing", best, weakest and comparisons.',
    properties: {
      groupBy: { type: 'string', enum: ['subject', 'class', 'student'] },
      className: describe.className,
      studentName: describe.studentName,
      subject: describe.subject,
    },
    required: ['groupBy'],
    schema: z.object({
      groupBy: z.enum(['subject', 'class', 'student']),
      className: text,
      studentName: text,
      subject: text,
    }),
    run: async (input, user) => {
      const results = await prisma.result.findMany({
        where: resultFilter(user, input),
        select: {
          score: true,
          student,
          exam: { select: { lesson } },
          assignment: { select: { lesson } },
        },
      });
      const label = (item: (typeof results)[number]) => {
        if (input.groupBy === 'class') return item.student.class.name;
        if (input.groupBy === 'student') return fullName(item.student);
        return (item.exam ?? item.assignment)?.lesson.subject.name ?? 'Other';
      };
      const rows = groupBy(results, (item) =>
        input.groupBy === 'student' ? item.student.id : label(item)
      )
        .map((items): [string, number, number] => [
          label(items[0]),
          Math.round(
            (items.reduce((sum, item) => sum + item.score, 0) / items.length) *
              10
          ) / 10,
          items.length,
        ])
        .sort((a, b) => b[1] - a[1]);
      return {
        title: `Average marks by ${input.groupBy}`,
        detail: sentence([...where(input), 'highest first']),
        columns: [
          input.groupBy.charAt(0).toUpperCase() + input.groupBy.slice(1),
          'Average',
          'Results',
        ],
        bars: true,
        ...cut(rows),
      };
    },
  }),

  upcoming_work: defineTool({
    roles: EVERYONE,
    description:
      'Exams that will take place and assignments that are due in the coming days.',
    properties: {
      kind: { type: 'string', enum: ['exams', 'assignments', 'both'] },
      days: {
        type: 'integer',
        description: 'How many days ahead to look, 7 for a week.',
      },
      className: describe.className,
      subject: describe.subject,
    },
    required: ['kind', 'days'],
    schema: z.object({
      kind: z.enum(['exams', 'assignments', 'both']),
      days: z.coerce.number().int().min(1).max(120),
      className: text,
      subject: text,
    }),
    run: async ({ kind, days, ...input }, user) => {
      const today = schoolToday();
      const when = {
        gte: new Date(),
        lt: atSchoolTime(addDays(today, days + 1)),
      };
      const lessons: Prisma.LessonWhereInput = {
        AND: [
          readableLessons(user),
          ...(input.className ? [{ class: classFilter(input.className) }] : []),
          ...(input.subject
            ? [{ subject: { name: contains(input.subject) } }]
            : []),
        ],
      };
      const [exams, assignments] = await Promise.all([
        kind === 'assignments'
          ? []
          : prisma.exam.findMany({
              where: { lesson: lessons, startTime: when },
              select: { title: true, startTime: true, lesson },
            }),
        kind === 'exams'
          ? []
          : prisma.assignment.findMany({
              where: { lesson: lessons, dueDate: when },
              select: { title: true, dueDate: true, lesson },
            }),
      ]);
      const rows = [
        ...exams.map((item) => ({ ...item, type: 'Exam', at: item.startTime })),
        ...assignments.map((item) => ({
          ...item,
          type: 'Assignment due',
          at: item.dueDate,
        })),
      ]
        .sort((a, b) => a.at.getTime() - b.at.getTime())
        .map((item) => [
          formatDay(schoolToday(item.at)),
          item.type,
          item.lesson.subject.name,
          item.title,
          item.lesson.class.name,
        ]);
      return {
        title: {
          exams: 'Coming exams',
          assignments: 'Assignments due',
          both: 'Coming exams and assignments',
        }[kind],
        detail: sentence([
          days === 1 ? 'until tomorrow' : `next ${days} days`,
          ...where(input),
        ]),
        columns: ['Date', 'Type', 'Subject', 'Title', 'Class'],
        ...cut(rows),
      };
    },
  }),

  at_risk_students: defineTool({
    roles: STAFF,
    description:
      'Students who need attention because of absence or falling marks, most urgent first, with the reasons.',
    properties: { className: describe.className },
    schema: z.object({ className: text }),
    run: async ({ className }, user) => {
      const name = className?.replace(/^(class|grade)\s+/i, '').toLowerCase();
      // A bare grade number covers every class of that grade.
      const classes =
        name && /^\d+$/.test(name)
          ? (
              await prisma.class.findMany({
                where: classFilter(name),
                select: { name: true },
              })
            ).map((item) => item.name.toLowerCase())
          : name && [name];
      const list = (await getRiskList(user)).filter(
        (row) => !classes || classes.includes(row.className.toLowerCase())
      );
      return {
        title: 'Students who need attention',
        detail: sentence(['most urgent first', ...where({ className })]),
        columns: ['Student', 'Class', 'Reasons'],
        ...cut(
          list.map((row) => [
            fullName(row),
            row.className,
            row.risk.reasons.join('. '),
          ])
        ),
      };
    },
  }),
};

export type ToolName = keyof typeof TOOLS;

const isTool = (name: string): name is ToolName => Object.hasOwn(TOOLS, name);

/** The functions this role may use, in the form an AI service expects. */
export const toolsFor = (role: Role): AiTool[] =>
  Object.entries(TOOLS)
    .filter(([, tool]) => tool.roles.includes(role))
    .map(([name, { description, properties, required }]) => ({
      name,
      description,
      parameters: { type: 'object', properties, required: required ?? [] },
    }));

/** Runs a function by name. The name and the input may come from a model. */
export const runTool = async (
  name: string,
  input: unknown,
  user: CurrentUser
): Promise<Answer> => {
  const tool = isTool(name) ? TOOLS[name] : undefined;
  if (!tool?.roles.includes(user.role)) {
    throw new ActionError('This question cannot be answered from here.');
  }
  const parsed = tool.schema.safeParse(input);
  if (!parsed.success) {
    throw new ActionError(
      'The question was not clear enough. Try naming the class, subject or period.'
    );
  }
  const run = tool.run as (
    input: unknown,
    user: CurrentUser
  ) => Promise<Answer>;
  return run(parsed.data, user);
};
