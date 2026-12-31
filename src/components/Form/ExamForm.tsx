'use client';
import { createExam, updateExam } from '@/lib/actions/exam.actions';
import { formatDateTimeLocal } from '@/lib/utils';
import type { ActionState } from '@/lib/run-action';
import { examSchema, ExamSchema } from '@/lib/schemas';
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
  startTime: Date;
  endTime: Date;
  lessonId: number;
};

type LessonsProps = {
  name: string;
  id: number;
};

const ExamForm = ({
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
  } = useForm<ExamSchema>({
    resolver: zodResolver(examSchema),
    defaultValues: data
      ? {
          id: data.id,
          title: data.title,
          startTime: data.startTime
            ? formatDateTimeLocal(data.startTime)
            : ('' as any),
          endTime: data.endTime
            ? formatDateTimeLocal(data.endTime)
            : ('' as any),
          lessonId: data.lessonId,
        }
      : {},
  });

  const [state, formAction] = useActionState<ActionState, ExamSchema>(
    type === 'create' ? createExam : updateExam,
    { success: false, error: false }
  );

  const [isPending, startPendingTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
      toast.success(
        `Exam has been ${type === 'create' ? 'created' : 'updated'} successfully!`
      );
    }
    if (state.error) {
      toast.error(
        state.message ??
          `Error ${type === 'create' ? 'creating' : 'updating'} exam!`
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
      {data && <input type="hidden" {...register('id')} />}

      <SectionHeader label="Exam details" />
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
            placeholder="e.g. Mid-Term Mathematics"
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
          <Label htmlFor="endTime" required>
            End date and time
          </Label>
          <input
            id="endTime"
            className={inputCls(!!errors.endTime)}
            type="datetime-local"
            {...register('endTime')}
          />
          <ErrorMsg msg={errors.endTime?.message?.toString()} />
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
      <SubmitButton pending={isPending} type={type} noun="exam" />
    </form>
  );
};

export default ExamForm;
