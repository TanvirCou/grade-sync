'use client';
import { createLesson, updateLesson } from '@/lib/actions/lesson.actions';
import { formatDateTimeLocal } from '@/lib/utils';
import type { ActionState } from '@/lib/run-action';
import { lessonSchema, LessonSchema } from '@/lib/schemas';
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
  name: string;
  day: string;
  startTime: Date;
  endTime: Date;
  classId: number;
  subjectId: number;
  teacherId: string;
};

type ClassProps = { name: string; id: number };
type SubjectsProps = { id: number; name: string };
type TeachersDataProps = { name: string; id: string; surname: string };

const LessonForm = ({
  data,
  type,
  setOpen,
  subjects,
  classes,
  teachersData,
}: {
  data?: DataProps;
  type: 'create' | 'update';
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  subjects?: SubjectsProps[];
  classes?: ClassProps[];
  teachersData?: TeachersDataProps[];
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LessonSchema>({
    resolver: zodResolver(lessonSchema),
    defaultValues: data
      ? {
          id: data.id,
          name: data.name,
          day: data.day as any,
          startTime: data.startTime
            ? formatDateTimeLocal(data.startTime)
            : ('' as any),
          endTime: data.endTime
            ? formatDateTimeLocal(data.endTime)
            : ('' as any),
          classId: data.classId,
          subjectId: data.subjectId,
          teacherId: data.teacherId,
        }
      : {},
  });

  const [state, formAction] = useActionState<ActionState, LessonSchema>(
    type === 'create' ? createLesson : updateLesson,
    { success: false, error: false }
  );

  const [isPending, startPendingTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
      toast.success(
        `Lesson has been ${type === 'create' ? 'created' : 'updated'} successfully!`
      );
    }
    if (state.error) {
      toast.error(
        state.message ??
          `Error ${type === 'create' ? 'creating' : 'updating'} lesson!`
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

      <SectionHeader label="Lesson details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="name" required>
            Lesson name
          </Label>
          <input
            id="name"
            className={inputCls(!!errors.name)}
            type="text"
            {...register('name')}
            placeholder="e.g. Introduction to Algebra"
          />
          <ErrorMsg msg={errors.name?.message} />
        </div>

        <div>
          <Label htmlFor="day" required>
            Day
          </Label>
          <select
            id="day"
            className={inputCls(!!errors.day)}
            {...register('day')}
          >
            <option value="">Select a day</option>
            <option value="MONDAY">Monday</option>
            <option value="TUESDAY">Tuesday</option>
            <option value="WEDNESDAY">Wednesday</option>
            <option value="THURSDAY">Thursday</option>
            <option value="FRIDAY">Friday</option>
          </select>
          <ErrorMsg msg={errors.day?.message} />
        </div>

        <div>
          <Label htmlFor="subjectId" required>
            Subject
          </Label>
          <select
            id="subjectId"
            className={inputCls(!!errors.subjectId)}
            {...register('subjectId')}
          >
            <option value="">Select a subject</option>
            {subjects?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <ErrorMsg msg={errors.subjectId?.message?.toString()} />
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

        <div>
          <Label htmlFor="classId" required>
            Class
          </Label>
          <select
            id="classId"
            className={inputCls(!!errors.classId)}
            {...register('classId')}
          >
            <option value="">Select a class</option>
            {classes?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <ErrorMsg msg={errors.classId?.message?.toString()} />
        </div>

        <div>
          <Label htmlFor="teacherId" required>
            Teacher
          </Label>
          <select
            id="teacherId"
            className={inputCls(!!errors.teacherId)}
            {...register('teacherId')}
          >
            <option value="">Select a teacher</option>
            {teachersData?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name + ' ' + t.surname}
              </option>
            ))}
          </select>
          <ErrorMsg msg={errors.teacherId?.message?.toString()} />
        </div>
      </div>

      <div className="h-8 shrink-0" />
      <SubmitButton pending={isPending} type={type} noun="lesson" />
    </form>
  );
};

export default LessonForm;
