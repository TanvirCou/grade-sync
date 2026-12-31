import Panel from '@/components/ui/Panel';
import { prisma } from '@/lib/prisma';
import { formatDate, fullName } from '@/lib/utils';

/** Shared comments only. A draft never leaves the teacher's page. */
const TeacherComments = async ({ studentId }: { studentId: string }) => {
  const comments = await prisma.reportComment.findMany({
    where: { studentId, approved: { not: null } },
    select: {
      id: true,
      authorId: true,
      language: true,
      approved: true,
      approvedAt: true,
    },
    orderBy: { approvedAt: 'desc' },
  });
  if (comments.length === 0) return null;

  const teachers = await prisma.teacher.findMany({
    where: { id: { in: comments.map((comment) => comment.authorId) } },
    select: { id: true, name: true, surname: true },
  });

  return (
    <Panel title="From the teachers">
      <ul className="flex flex-col gap-5">
        {comments.map((comment) => {
          const teacher = teachers.find(({ id }) => id === comment.authorId);
          return (
            <li key={comment.id}>
              <p className="whitespace-pre-line leading-relaxed">
                {comment.approved}
              </p>
              <p className="mt-1.5 text-[13px] text-muted">
                {teacher ? fullName(teacher) : 'School office'}
                {comment.approvedAt && `, ${formatDate(comment.approvedAt)}`}
              </p>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
};

export default TeacherComments;
