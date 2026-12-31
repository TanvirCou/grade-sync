'use client';
import {
  createAssignment,
  updateAssignment,
} from '@/lib/actions/assignment.actions';
import { formatDateTimeLocal } from '@/lib/utils';
import type { ActionState } from '@/lib/run-action';
import { assignmentSchema, AssignmentSchema } from '@/lib/schemas';
import {
  ErrorMsg,
  inputCls,
  Label,
  SectionHeader,
  SubmitButton,
} from './fields';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import React, {
  startTransition,
  useActionState,
  useEffect,
  useTransition,
} from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';

type DataProps = {
  id: number;
  title: string;
  startDate: Date;
  dueDate: Date;
  lessonId: number;
};

type LessonsProps = {
  name: string;
  id: number;
};

const AssignmentForm = ({
  data,
  type,
  setOpen,
  lessons,
}: {
  data?: DataProps;
  type: 'create' | 'update';
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  lessons?: LessonsProps[];
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AssignmentSchema>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: data
      ? {
          id: data.id,
          title: data.title,
          startTime: data.startDate
            ? formatDateTimeLocal(data.startDate)
            : ('' as any),
          dueTime: data.dueDate
            ? formatDateTimeLocal(data.dueDate)
            : ('' as any),
          lessonId: data.lessonId,
        }
      : {},
  });

  const [state, formAction] = useActionState<ActionState, AssignmentSchema>(
    type === 'create' ? createAssignment : updateAssignment,
    { success: false, error: false }
  );

  const [isPending, startPendingTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
      toast.success(
        `Assignment has been ${type === 'create' ? 'created' : 'updated'} successfully!`
      );
    }
    if (state.error) {
      toast.error(
        state.message ??
          `Error ${type === 'create' ? 'creating' : 'updating'} assignment!`
      );
    }
  }, [state, setOpen, router, type]);

  const onSubmit = handleSubmit((formData) => {
    startPendingTransition(() => {
      startTransition(() => {
        formAction(formData);
      });
    });
  });

  return (
    <form onSubmit={onSubmit} className="flex min-h-full flex-col">
      {/* Hidden id for update */}
      {data && <input type="hidden" {...register('id')} />}

      <SectionHeader label="Assignment details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="title" required>
            Title
          </Label>
          <input
            id="title"
            className={inputCls(!!errors.title)}
            type="text"
            {...register('title')}
            placeholder="e.g. Chapter 5 Exercise"
          />
          <ErrorMsg msg={errors.title?.message} />
        </div>

        <div>
          <Label htmlFor="startTime" required>
            Start date and time
          </Label>
          <input
            id="startTime"
            className={inputCls(!!errors.startTime)}
            type="datetime-local"
            {...register('startTime')}
          />
          <ErrorMsg msg={errors.startTime?.message?.toString()} />
        </div>

        <div>
          <Label htmlFor="dueTime" required>
            Due date and time
          </Label>
          <input
            id="dueTime"
            className={inputCls(!!errors.dueTime)}
            type="datetime-local"
            {...register('dueTime')}
          />
          <ErrorMsg msg={errors.dueTime?.message?.toString()} />
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="lessonId" required>
            Lesson
          </Label>
          <select
            id="lessonId"
            className={inputCls(!!errors.lessonId)}
            {...register('lessonId')}
          >
            <option value="">Select a lesson</option>
            {lessons?.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
          <ErrorMsg msg={errors.lessonId?.message?.toString()} />
        </div>
      </div>

      <div className="h-8 shrink-0" />
      <SubmitButton pending={isPending} type={type} noun="assignment" />
    </form>
  );
};

export default AssignmentForm;
