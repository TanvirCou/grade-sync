'use client';
import { createResult, updateResult } from '@/lib/actions/result.action';
import type { ActionState } from '@/lib/run-action';
import { resultSchema, ResultSchema } from '@/lib/schemas';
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
  score: number;
  resultType: 'EXAM' | 'ASSIGNMENT';
  examId: number;
  assignmentId: number;
  studentId: string;
};

type ExamProps = { id: number; title: string };
type AssignmentProps = { id: number; title: string };

const ResultForm = ({
  data,
  type,
  setOpen,
  exams,
  assignments,
}: {
  data?: DataProps;
  type: 'create' | 'update';
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  exams?: ExamProps[];
  assignments?: AssignmentProps[];
}) => {
  const {
    register,
    control,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<ResultSchema>({
    resolver: zodResolver(resultSchema),
    defaultValues: data
      ? {
          id: data.id,
          score: data.score,
          resultType: data.resultType,
          examId: data.examId,
          assignmentId: data.assignmentId,
          studentId: data.studentId,
        }
      : { studentId: '' },
  });

  const [state, formAction] = useActionState<ActionState, ResultSchema>(
    type === 'create' ? createResult : updateResult,
    { success: false, error: false }
  );

  const resType = watch('resultType');
  const [isPending, startPendingTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
      toast.success(
        `Result has been ${type === 'create' ? 'created' : 'updated'} successfully!`
      );
    }
    if (state.error) {
      toast.error(
        state.message ??
          `Error ${type === 'create' ? 'creating' : 'updating'} result!`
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

      <SectionHeader label="Result details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
          <Label htmlFor="score" required>
            Score
          </Label>
          <input
            id="score"
            className={inputCls(!!errors.score)}
            type="number"
            {...register('score')}
            placeholder="e.g. 85"
          />
          <ErrorMsg msg={errors.score?.message?.toString()} />
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="resultType" required>
            Result type
          </Label>
          <select
            id="resultType"
            className={inputCls(!!errors.resultType)}
            {...register('resultType')}
          >
            <option value="">Select a type</option>
            <option value="ASSIGNMENT">Assignment</option>
            <option value="EXAM">Exam</option>
          </select>
          <ErrorMsg msg={errors.resultType?.message?.toString()} />
        </div>

        {resType === 'ASSIGNMENT' && (
          <div className="sm:col-span-2">
            <Label htmlFor="assignmentId" required>
              Assignment
            </Label>
            <select
              id="assignmentId"
              className={inputCls(!!errors.assignmentId)}
              {...register('assignmentId')}
            >
              <option value="">Select assignment</option>
              {assignments?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
            <ErrorMsg msg={errors.assignmentId?.message?.toString()} />
          </div>
        )}

        {resType === 'EXAM' && (
          <div className="sm:col-span-2">
            <Label htmlFor="examId" required>
              Exam
            </Label>
            <select
              id="examId"
              className={inputCls(!!errors.examId)}
              {...register('examId')}
            >
              <option value="">Select exam</option>
              {exams?.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
            </select>
            <ErrorMsg msg={errors.examId?.message?.toString()} />
          </div>
        )}
      </div>

      <div className="h-8 shrink-0" />
      <SubmitButton pending={isPending} type={type} noun="result" />
    </form>
  );
};

export default ResultForm;
