'use client';
import { createSubject, updateSubject } from '@/lib/actions/subject.actions';
import type { ActionState } from '@/lib/run-action';
import { subjectSchema, SubjectSchema } from '@/lib/schemas';
import {
  ErrorMsg,
  inputCls,
  Label,
  SectionHeader,
  SubmitButton,
} from './fields';
import ChoiceGroup from './ChoiceGroup';
import { zodResolver } from '@hookform/resolvers/zod';
import { Teacher } from '@prisma/client';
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
  teachers: Teacher[];
};

type TeachersDataProps = {
  name: string;
  id: string;
  surname: string;
};

const SubjectForm = ({
  data,
  type,
  setOpen,
  teachersData,
}: {
  data?: DataProps;
  type: 'create' | 'update';
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  teachersData?: TeachersDataProps[];
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SubjectSchema>({
    resolver: zodResolver(subjectSchema),
    defaultValues: data
      ? {
          id: data.id,
          name: data.name,
          teachers: data.teachers.map((t) => t.id),
        }
      : { teachers: [] },
  });

  const [state, formAction] = useActionState<ActionState, SubjectSchema>(
    type === 'create' ? createSubject : updateSubject,
    { success: false, error: false }
  );

  const [isPending, startPendingTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
      toast.success(
        `Subject ${type === 'create' ? 'created' : 'updated'} successfully!`
      );
    }
    if (state.error) {
      toast.error(
        state.message ??
          `Error ${type === 'create' ? 'creating' : 'updating'} subject!`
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

      <SectionHeader label="Subject details" />
      <div className="grid grid-cols-1 gap-3">
        <div>
          <Label htmlFor="name" required>
            Subject name
          </Label>
          <input
            id="name"
            className={inputCls(!!errors.name)}
            type="text"
            {...register('name')}
            placeholder="e.g. Mathematics"
          />
          <ErrorMsg msg={errors.name?.message} />
        </div>

        <div>
          <ChoiceGroup
            legend="Teachers"
            options={(teachersData ?? []).map((t) => ({
              value: t.id,
              label: `${t.name} ${t.surname}`,
            }))}
            field={register('teachers')}
            empty="Add a teacher first, then assign them here."
          />
          <ErrorMsg msg={errors.teachers?.message?.toString()} />
        </div>
      </div>

      <div className="h-8 shrink-0" />
      <SubmitButton pending={isPending} type={type} noun="subject" />
    </form>
  );
};

export default SubjectForm;
