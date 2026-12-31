import CommentEditor, {
  type CommentRow,
} from '@/components/Insight/CommentEditor';
import Avatar from '@/components/ui/Avatar';
import DataTable from '@/components/ui/DataTable';
import PageHead from '@/components/ui/PageHead';
import { isAiReady } from '@/lib/ai';
import { requirePage } from '@/lib/page-access';
import { prisma } from '@/lib/prisma';
import { getStudentFacts } from '@/lib/report-comments';
import { studentScope } from '@/lib/scopes';
import { fullName } from '@/lib/utils';
import type { Metadata } from 'next';
import Link from 'next/link';

type SearchParams = Promise<{ [key: string]: string | undefined }>;

export const metadata: Metadata = { title: 'GradeSync | Report comments' };

const Status = ({ comment }: { comment: CommentRow['comment'] }) => {
  const [label, tone] = comment?.draft
    ? ['Draft', 'bg-marigold-tint text-marigold-deep']
    : comment?.approved
      ? ['Shared', 'bg-pine-tint text-pine-deep']
      : ['Not written', 'bg-page text-muted'];
  return <span className={`chip ${tone}`}>{label}</span>;
};

const ReportCommentsPage = async (props: { searchParams: SearchParams }) => {
  const user = await requirePage('/report-comments(.*)');
  const { classId } = await props.searchParams;

  const scope = studentScope(user);
  const [classes, aiReady] = await Promise.all([
    prisma.class.findMany({
      where: { students: { some: scope } },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    isAiReady(),
  ]);
  const selected =
    classes.find((item) => String(item.id) === classId) ?? classes[0];

  const students = selected
    ? await prisma.student.findMany({
        where: { AND: [scope, { classId: selected.id }] },
        select: {
          id: true,
          name: true,
          surname: true,
          img: true,
          reportComments: {
            where: { authorId: user.id },
            select: { language: true, draft: true, approved: true },
          },
        },
        orderBy: { name: 'asc' },
      })
    : [];
  const facts = await getStudentFacts(
    user,
    students.map((student) => student.id)
  );
  const rows: CommentRow[] = students.map(({ reportComments, ...student }) => ({
    ...student,
    className: selected.name,
    facts: facts.get(student.id)!,
    comment: reportComments[0] ?? null,
  }));

  return (
    <>
      <PageHead title="Report comments">
        Write one comment for each student. Families see it on their dashboard
        after you share it.
      </PageHead>

      {classes.length > 1 && (
        <nav aria-label="Classes" className="mb-4 flex flex-wrap gap-2">
          {classes.map((item) => {
            const active = item.id === selected.id;
            return (
              <Link
                key={item.id}
                href={`/report-comments?classId=${item.id}`}
                aria-current={active ? 'page' : undefined}
                className={`btn h-9 px-3 ${active ? 'btn-primary' : 'btn-quiet'}`}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>
      )}

      <DataTable
        rows={rows}
        empty="There are no students in your classes yet."
        columns={[
          {
            header: 'Student',
            cell: (row) => (
              <span className="flex items-center gap-3">
                <Avatar {...row} />
                {fullName(row)}
              </span>
            ),
          },
          {
            header: 'Attendance',
            cell: (row) =>
              row.facts.attendancePercent === null
                ? '-'
                : `${row.facts.attendancePercent}%`,
          },
          {
            header: 'Subjects with marks',
            cell: (row) => row.facts.subjects.length,
          },
          {
            header: 'Comment',
            cell: (row) => <Status comment={row.comment} />,
          },
        ]}
        actions={(row) => <CommentEditor row={row} aiReady={aiReady} />}
      />
    </>
  );
};

export default ReportCommentsPage;
