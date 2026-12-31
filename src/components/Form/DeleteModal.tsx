'use client';
import { deleteAnnouncement } from '@/lib/actions/announcement.actions';
import { deleteAssignment } from '@/lib/actions/assignment.actions';
import { deleteAttendance } from '@/lib/actions/attendance.actions';
import { deleteClass } from '@/lib/actions/class.actions';
import { deleteEvent } from '@/lib/actions/event.actions';
import { deleteExam } from '@/lib/actions/exam.actions';
import { deleteLesson } from '@/lib/actions/lesson.actions';
import { deleteParent } from '@/lib/actions/parent.actions';
import { deleteResult } from '@/lib/actions/result.action';
import { deleteStudent } from '@/lib/actions/student.actions';
import { deleteSubject } from '@/lib/actions/subject.actions';
import { deleteTeacher } from '@/lib/actions/teacher.actions';
import type { ActionState } from '@/lib/run-action';
import { LoaderCircle, Trash2 } from 'lucide-react';
import Overlay from '@/components/ui/Overlay';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

type TableProps =
  | 'teacher'
  | 'student'
  | 'parent'
  | 'subject'
  | 'class'
  | 'lesson'
  | 'exam'
  | 'assignment'
  | 'result'
  | 'attendance'
  | 'event'
  | 'announcement';

type DeleteModalProps = {
  table: TableProps;
  id?: number | string;
};

const deleteActionMap = {
  subject: deleteSubject,
  class: deleteClass,
  teacher: deleteTeacher,
  student: deleteStudent,
  exam: deleteExam,
  assignment: deleteAssignment,
  announcement: deleteAnnouncement,
  parent: deleteParent,
  lesson: deleteLesson,
  event: deleteEvent,
  result: deleteResult,
  attendance: deleteAttendance,
};

const DeleteModal = ({ table, id }: DeleteModalProps) => {
  const [open, setOpen] = useState(false);

  const [state, formAction, isPending] = useActionState<ActionState, FormData>(
    deleteActionMap[table],
    {
      success: false,
      error: false,
    }
  );

  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
      toast.success(`${table} deleted successfully!`);
    }
    if (state.error) {
      toast.error(state.message ?? `Error in deleting ${table}!`);
    }
  }, [state, setOpen, router, table]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="icon-btn hover:bg-brick-tint hover:text-brick-deep"
        aria-label={`Delete ${table}`}
      >
        <Trash2 size={16} />
      </button>

      {open && (
        <Overlay
          title={`Delete this ${table}?`}
          variant="dialog"
          onClose={() => setOpen(false)}
        >
          <p className="leading-relaxed text-muted">
            {table === 'student'
              ? 'Their results, attendance and sign-in are deleted too. '
              : ''}
            You cannot undo this.
          </p>
          <form
            action={formAction}
            className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
          >
            <input type="hidden" name="id" value={id} />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn btn-quiet"
            >
              Keep it
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="btn btn-danger"
            >
              {isPending && (
                <LoaderCircle size={17} className="animate-spin" aria-hidden />
              )}
              Delete {table}
            </button>
          </form>
        </Overlay>
      )}
    </>
  );
};

export default DeleteModal;
