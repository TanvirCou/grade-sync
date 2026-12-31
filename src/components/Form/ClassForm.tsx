'use client';
import { createClass, updateClass } from '@/lib/actions/class.actions';
import type { ActionState } from '@/lib/run-action';
import { classSchema, ClassSchema } from '@/lib/schemas';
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
  capacity: number;
  gradeId: number;
  supervisorId: number;
};

type TeachersDataProps = {
  name: string;
  id: string;
  surname: string;
};

type ClassGradesProps = {
  id: number;
  level: number;
};

const ClassForm = ({
  data,
  type,
  setOpen,
  teachersData,
  classGrades,
}: {
  data?: DataProps;
  type: 'create' | 'update';
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  teachersData?: TeachersDataProps[];
  classGrades?: ClassGradesProps[];
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ClassSchema>({
    resolver: zodResolver(classSchema),
    defaultValues: data
      ? {
          id: data.id,
          name: data.name,
          capacity: data.capacity,
          gradeId: data.gradeId,
          supervisorId: String(data.supervisorId ?? ''),
        }
      : {},
  });

  const [state, formAction] = useActionState<ActionState, ClassSchema>(
    type === 'create' ? createClass : updateClass,
    { success: false, error: false }
  );

  const [isPending, startPendingTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
      toast.success(
        `Class ${type === 'create' ? 'created' : 'updated'} successfully!`
      );
    }
    if (state.error) {
      toast.error(
        state.message ??
          `Error ${type === 'create' ? 'creating' : 'updating'} class!`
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

      <SectionHeader label="Class details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="name" required>
            Class name
          </Label>
          <input
            id="name"
            className={inputCls(!!errors.name)}
            type="text"
            {...register('name')}
            placeholder="e.g. Class 10-A"
          />
          <ErrorMsg msg={errors.name?.message} />
        </div>

        <div>
          <Label htmlFor="capacity" required>
            Capacity
          </Label>
          <input
            id="capacity"
            className={inputCls(!!errors.capacity)}
            type="number"
            {...register('capacity')}
            placeholder="e.g. 30"
          />
          <ErrorMsg msg={errors.capacity?.message} />
        </div>

        <div>
          <Label htmlFor="gradeId" required>
            Grade
          </Label>
          <select
            id="gradeId"
            className={inputCls(!!errors.gradeId)}
            {...register('gradeId')}
          >
            <option value="">Select a grade</option>
            {classGrades?.map((grade) => (
              <option key={grade.id} value={grade.id}>
                Grade {grade.level}
              </option>
            ))}
          </select>
          <ErrorMsg msg={errors.gradeId?.message} />
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="supervisorId">
            Supervisor{' '}
            <span className="font-normal text-muted">(optional)</span>
          </Label>
          <select
            id="supervisorId"
            className={inputCls(!!errors.supervisorId)}
            {...register('supervisorId')}
          >
            <option value="">Select a teacher</option>
            {teachersData?.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.name + ' ' + teacher.surname}
              </option>
            ))}
          </select>
          <ErrorMsg msg={errors.supervisorId?.message} />
        </div>
      </div>

      <div className="h-8 shrink-0" />
      <SubmitButton pending={isPending} type={type} noun="class" />
    </form>
  );
};

export default ClassForm;
