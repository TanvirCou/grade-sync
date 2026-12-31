import { z } from 'zod';

// Shared by the browser forms and the server actions. The forms submit the
// parsed output, which the server parses again, so every schema must accept
// its own output.

const emptyToNull = (value: unknown) =>
  value === '' || value === undefined ? null : value;

const requiredId = (message: string) =>
  z.coerce.number({ message }).int({ message }).positive({ message });

const optionalId = z.preprocess(
  emptyToNull,
  z.coerce.number().int().positive().nullable()
);

const requiredText = (message: string) =>
  z.string({ message }).trim().min(1, { message });

const optionalText = z.preprocess(emptyToNull, z.string().trim().nullable());

const optionalEmail = z.preprocess(
  emptyToNull,
  z.string().email({ message: 'Invalid email address!' }).nullable()
);

// z.coerce.date() turns null into 1 January 1970, so reject it first.
const requiredDate = (message: string) =>
  z.preprocess(
    (value) => (value === null || value === '' ? undefined : value),
    z.coerce.date({ errorMap: () => ({ message }) })
  );

const isInOrder = (item: { startTime: Date; endTime: Date }) =>
  item.endTime > item.startTime;
const NOT_IN_ORDER = {
  path: ['endTime'],
  message: 'End time must be after the start time',
};

const recordId = z.coerce.number().int().positive().optional();

const account = {
  id: z.string().min(1).optional(),
  username: z
    .string()
    .min(3, { message: 'Username must be at least 3 characters long!' })
    .max(20, { message: 'Username must be at most 20 characters long!' }),
  password: z
    .string()
    .min(8, { message: 'Password must be at least 8 characters long!' })
    .optional()
    .or(z.literal('')),
  name: requiredText('First name is required!'),
  surname: requiredText('Last name is required!'),
  email: optionalEmail,
};

const person = {
  ...account,
  phone: optionalText,
  address: requiredText('Address is required!'),
  img: z.string().url().startsWith('https://res.cloudinary.com/').optional(),
  bloodType: requiredText('Blood Type is required!'),
  birthday: requiredDate('Birthday is required!'),
  sex: z.enum(['MALE', 'FEMALE'], { message: 'Sex is required!' }),
};

export const studentSchema = z.object({
  ...person,
  gradeId: requiredId('Grade is required!'),
  classId: requiredId('Class is required!'),
  parentId: requiredText('Parent is required!'),
});
export type StudentSchema = z.infer<typeof studentSchema>;

export const teacherSchema = z.object({
  ...person,
  subjects: z.array(z.string().regex(/^\d+$/)),
});
export type TeacherSchema = z.infer<typeof teacherSchema>;

export const parentSchema = z.object({
  ...account,
  phone: requiredText('Phone number is required!'),
  address: z.string(),
  studentsId: z.string().optional(),
});
export type ParentSchema = z.infer<typeof parentSchema>;

export const subjectSchema = z.object({
  id: recordId,
  name: requiredText('Subject name is required'),
  teachers: z.array(z.string().min(1)),
});
export type SubjectSchema = z.infer<typeof subjectSchema>;

export const classSchema = z.object({
  id: recordId,
  name: requiredText('Class name is required'),
  capacity: z.coerce.number().int().min(1, { message: 'Capacity is required' }),
  gradeId: requiredId('Grade is required'),
  supervisorId: optionalText,
});
export type ClassSchema = z.infer<typeof classSchema>;

export const lessonSchema = z
  .object({
    id: recordId,
    name: requiredText('Lesson name is required'),
    day: z.enum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'], {
      message: 'Day is required!',
    }),
    startTime: requiredDate('Start time is required'),
    endTime: requiredDate('End time is required'),
    subjectId: requiredId('Subject is required'),
    classId: requiredId('Class is required'),
    teacherId: requiredText('Teacher is required'),
  })
  .refine(isInOrder, NOT_IN_ORDER);
export type LessonSchema = z.infer<typeof lessonSchema>;

export const examSchema = z
  .object({
    id: recordId,
    title: requiredText('Exam title is required'),
    startTime: requiredDate('Start time is required'),
    endTime: requiredDate('End time is required'),
    lessonId: requiredId('Lesson is required'),
  })
  .refine(isInOrder, NOT_IN_ORDER);
export type ExamSchema = z.infer<typeof examSchema>;

export const assignmentSchema = z
  .object({
    id: recordId,
    title: requiredText('Assignment title is required'),
    startTime: requiredDate('Start time is required'),
    dueTime: requiredDate('Due time is required'),
    lessonId: requiredId('Lesson is required'),
  })
  .refine((item) => item.dueTime > item.startTime, {
    path: ['dueTime'],
    message: 'Due time must be after the start time',
  });
export type AssignmentSchema = z.infer<typeof assignmentSchema>;

export const resultSchema = z
  .object({
    id: recordId,
    score: z.preprocess(
      // Number('') is 0, so an empty field must be rejected explicitly.
      (value) => (value === '' || value === null ? undefined : value),
      z.coerce
        .number({ message: 'Score is required' })
        .int({ message: 'Score must be a whole number' })
        .min(0, { message: 'Score cannot be negative' })
        .max(100, { message: 'Score cannot be more than 100' })
    ),
    resultType: z.enum(['EXAM', 'ASSIGNMENT'], { message: 'Type is required' }),
    examId: optionalId,
    assignmentId: optionalId,
    studentId: requiredText('Student is required'),
  })
  .superRefine((result, ctx) => {
    if (result.resultType === 'EXAM' && !result.examId) {
      ctx.addIssue({
        code: 'custom',
        path: ['examId'],
        message: 'Exam is required',
      });
    }
    if (result.resultType === 'ASSIGNMENT' && !result.assignmentId) {
      ctx.addIssue({
        code: 'custom',
        path: ['assignmentId'],
        message: 'Assignment is required',
      });
    }
  });
export type ResultSchema = z.infer<typeof resultSchema>;

export const attendanceSchema = z.object({
  id: recordId,
  date: requiredDate('Date is required'),
  attendanceStatus: z.enum(['PRESENT', 'ABSENT'], {
    message: 'Attendance Status is required!',
  }),
  lessonId: requiredId('Lesson is required'),
  studentId: requiredText('Student is required'),
});
export type AttendanceSchema = z.infer<typeof attendanceSchema>;

export const eventSchema = z
  .object({
    id: recordId,
    title: requiredText('Event title is required'),
    description: requiredText('Description is required'),
    startTime: requiredDate('Start time is required'),
    endTime: requiredDate('End time is required'),
    classId: optionalId,
  })
  .refine(isInOrder, NOT_IN_ORDER);
export type EventSchema = z.infer<typeof eventSchema>;

export const announcementSchema = z.object({
  id: recordId,
  title: requiredText('Announcement title is required'),
  description: requiredText('Description is required'),
  date: requiredDate('Date is required'),
  classId: optionalId,
});
export type AnnouncementSchema = z.infer<typeof announcementSchema>;

const AI_PROVIDERS = ['GEMINI', 'OPENAI', 'CLAUDE'] as const;
const aiProvider = z.enum(AI_PROVIDERS, { message: 'Choose an AI service' });
const newKey = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    // Header values: no spaces or line breaks from a careless paste.
    .regex(/^[\x21-\x7e]{10,400}$/, {
      message: 'This does not look like a key',
    })
    .nullable()
);
const price = z.preprocess(
  emptyToNull,
  z.coerce.number().min(0, { message: 'A price cannot be negative' }).nullable()
);

export const aiKeySchema = z.object({ aiProvider, aiKey: newKey });
export type AiKeySchema = z.infer<typeof aiKeySchema>;

export const aiSettingsSchema = aiKeySchema.extend({
  aiModel: requiredText('Choose a model').pipe(z.string().max(120)),
  aiInputPrice: price,
  aiOutputPrice: price,
  aiDailyLimit: z.coerce
    .number({ message: 'Enter a daily limit' })
    .int({ message: 'The limit must be a whole number' })
    .min(1, { message: 'The limit must be at least 1' })
    .max(100_000, { message: 'This limit is too high' }),
});
export type AiSettingsSchema = z.infer<typeof aiSettingsSchema>;

export const emailSettingsSchema = z.object({
  emailKey: newKey,
  emailFrom: requiredText('Sender address is required').pipe(
    z.string().email({ message: 'Invalid email address!' })
  ),
  notifyAbsences: z.boolean(),
  notifyResults: z.boolean(),
});
export type EmailSettingsSchema = z.infer<typeof emailSettingsSchema>;

export const removeKeySchema = z.object({ which: z.enum(['ai', 'email']) });

export const reviewSchema = z.object({
  studentId: requiredText('Student is required'),
  status: z.enum(['SEEN', 'WRONG']).nullable(),
});
export const studentIdSchema = z.object({
  studentId: requiredText('Student is required'),
});

export const questionSchema = z.object({
  question: requiredText('Type a question first').pipe(
    z.string().max(300, { message: 'Keep the question under 300 characters' })
  ),
});
export const readyQuestionSchema = z.object({ id: requiredText('Invalid id') });

const language = z.enum(['ENGLISH', 'BANGLA']);
export const draftCommentSchema = studentIdSchema.extend({ language });
export const saveCommentSchema = draftCommentSchema.extend({
  text: requiredText('Write a comment first').pipe(
    z.string().max(2000, { message: 'Keep the comment under 2000 characters' })
  ),
  approve: z.boolean(),
});

export const numericIdSchema = z.object({ id: requiredId('Invalid id') });
export const textIdSchema = z.object({ id: requiredText('Invalid id') });
