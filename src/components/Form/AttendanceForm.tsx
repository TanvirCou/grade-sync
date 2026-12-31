'use client';
import {
  createAttendance,
  updateAttendance,
} from '@/lib/actions/attendance.actions';
import type { ActionState } from '@/lib/run-action';
import { attendanceSchema, AttendanceSchema } from '@/lib/schemas';
import {
  ErrorMsg,
  inputCls,
  Label,
  SectionHeader,
  SubmitButton,
} from './fields';
import { PersonPicker } from './PersonSearch';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import React, {
  startTransition,
  useActionState,
  useEffect,
  useTransition,
} from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';

type DataProps = {
  id: number;
  date: Date;
  present: boolean;
  lessonId: number;
  studentId: string;
};

type LessonsProps = {
  name: string;
  id: number;
};

const AttendanceForm = ({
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
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<AttendanceSchema>({
    resolver: zodResolver(attendanceSchema),
    defaultValues: data
      ? {
          id: data.id,
          date: data.date.toISOString().split('T')[0] as any,
          attendanceStatus: data.present ? 'PRESENT' : 'ABSENT',
          lessonId: data.lessonId,
          studentId: data.studentId,
        }
      : { studentId: '' },
  });

  const [state, formAction] = useActionState<ActionState, AttendanceSchema>(
    type === 'create' ? createAttendance : updateAttendance,
    { success: false, error: false }
  );

  const [isPending, startPendingTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
      toast.success(
        `Attendance has been ${type === 'create' ? 'created' : 'updated'} successfully!`
      );
    }
    if (state.error) {
      toast.error(
        state.message ??
          `Error ${type === 'create' ? 'creating' : 'updating'} attendance!`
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

      <SectionHeader label="Attendance details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="date" required>
            Date
          </Label>
          <input
            id="date"
            className={inputCls(!!errors.date)}
            type="date"
            {...register('date')}
          />
          <ErrorMsg msg={errors.date?.message?.toString()} />
        </div>

        <div>
          <Label htmlFor="attendanceStatus" required>
            Attendance status
          </Label>
          <select
            id="attendanceStatus"
            className={inputCls(!!errors.attendanceStatus)}
            {...register('attendanceStatus')}
          >
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent</option>
          </select>
          <ErrorMsg msg={errors.attendanceStatus?.message?.toString()} />
        </div>

        <div>
          <Label required htmlFor="studentId">
            Student
          </Label>
          <Controller
            name="studentId"
            control={control}
            render={({ field }) => (
              <PersonPicker
                id="studentId"
                kind="students"
                value={field.value}
                onChange={field.onChange}
                hasError={!!errors.studentId}
              />
            )}
          />
          <ErrorMsg msg={errors.studentId?.message} />
        </div>

        <div>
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
      <SubmitButton pending={isPending} type={type} noun="attendance" />
    </form>
  );
};

export default AttendanceForm;
