'use server';

import { CommentLanguage, RiskStatus } from '@prisma/client';
import { askAi } from '../ai';
import { askPrompt, readyQuestions } from '../ask/questions';
import { runTool, toolsFor } from '../ask/tools';
import { CurrentUser } from '../auth';
import { ActionError } from '../errors';
import { prisma } from '../prisma';
import {
  commentPrompt,
  getStudentFacts,
  putNameBack,
} from '../report-comments';
import { explainPrompt, getRiskList, reasonsKey } from '../risk';
import { runAction } from '../run-action';
import {
  draftCommentSchema,
  questionSchema,
  readyQuestionSchema,
  reviewSchema,
  saveCommentSchema,
  studentIdSchema,
} from '../schemas';
import { studentScope } from '../scopes';
import { fullName } from '../utils';

const NOT_UNDERSTOOD =
  'I can look up absences, attendance, results, averages, and coming exams and assignments. Try asking about one of those.';

/** AI chooses the function; the answer comes from our own database. */
export const askQuestion = async (data: { question: string }) =>
  runAction(
    {
      roles: ['admin', 'teacher', 'student', 'parent'],
      schema: questionSchema,
      data,
    },
    async ({ question }, user) => {
      const { tool } = await askAi('ASK', user, {
        ...askPrompt(user.role, question),
        tools: toolsFor(user.role),
      });
      if (!tool) throw new ActionError(NOT_UNDERSTOOD);
      return runTool(tool.name, tool.input, user);
    }
  );

export const askReadyQuestion = async (data: { id: string }) =>
  runAction(
    {
      roles: ['admin', 'teacher', 'student', 'parent'],
      schema: readyQuestionSchema,
      data,
    },
    async ({ id }, user) => {
      const ready = readyQuestions(user.role).find((item) => item.id === id);
      if (!ready) throw new ActionError('This question does not exist.');
      return runTool(ready.tool, ready.input, user);
    }
  );

const findRisk = async (user: CurrentUser, studentId: string) => {
  const [row] = await getRiskList(user, studentId);
  if (!row) throw new ActionError('This student is not on your list any more.');
  return row;
};

export const explainRisk = async (data: { studentId: string }) =>
  runAction(
    { roles: ['admin', 'teacher'], schema: studentIdSchema, data },
    async ({ studentId }, user) => {
      const { risk, explanation, name } = await findRisk(user, studentId);
      if (explanation) return;

      const { text } = await askAi('RISK', user, explainPrompt(risk));
      if (!text) throw new ActionError('The AI service gave an empty answer.');

      const reasons = reasonsKey(risk);
      const written = putNameBack(text, name);
      await prisma.riskAlert.upsert({
        where: { studentId_reasons: { studentId, reasons } },
        create: { studentId, reasons, score: risk.score, explanation: written },
        update: { explanation: written },
      });
    }
  );

const authorName = async (user: CurrentUser) => {
  if (user.role === 'admin') return 'School office';
  const teacher = await prisma.teacher.findUnique({
    where: { id: user.id },
    select: { name: true, surname: true },
  });
  return teacher ? fullName(teacher) : 'Teacher';
};

/** Marks an alert as seen or wrong; no status puts it back on the list. */
export const reviewRisk = async (data: {
  studentId: string;
  status: RiskStatus | null;
}) =>
  runAction(
    { roles: ['admin', 'teacher'], schema: reviewSchema, data },
    async ({ studentId, status }, user) => {
      const { risk } = await findRisk(user, studentId);

      if (!status) {
        await prisma.riskAlert.updateMany({
          where: { studentId, status: { not: null } },
          data: { status: null, reviewedAt: null, reviewedBy: null },
        });
        return;
      }

      const reasons = reasonsKey(risk);
      const review = {
        status,
        score: risk.score,
        reviewedAt: new Date(),
        reviewedBy: await authorName(user),
      };
      await prisma.riskAlert.upsert({
        where: { studentId_reasons: { studentId, reasons } },
        create: { studentId, reasons, ...review },
        update: review,
      });
    }
  );

const findStudent = async (user: CurrentUser, studentId: string) => {
  const student = await prisma.student.findFirst({
    where: { AND: [studentScope(user), { id: studentId }] },
    select: { id: true, name: true },
  });
  if (!student) throw new ActionError('This student is not in your classes.');
  return student;
};

/** Returns a draft for the teacher to edit. Families do not see it. */
export const draftComment = async (data: {
  studentId: string;
  language: CommentLanguage;
}) =>
  runAction(
    { roles: ['admin', 'teacher'], schema: draftCommentSchema, data },
    async ({ studentId, language }, user) => {
      const student = await findStudent(user, studentId);
      const facts = (await getStudentFacts(user, [studentId])).get(studentId)!;
      if (facts.attendancePercent === null && facts.subjects.length === 0) {
        throw new ActionError(
          'There are no marks or attendance yet to write about.'
        );
      }

      const { text } = await askAi(
        'COMMENT',
        user,
        commentPrompt(facts, language)
      );
      if (!text) throw new ActionError('The AI service gave an empty answer.');
      return putNameBack(text, student.name).slice(0, 2000);
    }
  );

export const saveComment = async (data: {
  studentId: string;
  language: CommentLanguage;
  text: string;
  approve: boolean;
}) =>
  runAction(
    { roles: ['admin', 'teacher'], schema: saveCommentSchema, data },
    async ({ studentId, language, text, approve }, user) => {
      await findStudent(user, studentId);
      // A new draft leaves the approved text alone until it is approved too.
      const content = approve
        ? { language, draft: null, approved: text, approvedAt: new Date() }
        : { language, draft: text };
      await prisma.reportComment.upsert({
        where: { studentId_authorId: { studentId, authorId: user.id } },
        create: { studentId, authorId: user.id, ...content },
        update: content,
      });
    }
  );
