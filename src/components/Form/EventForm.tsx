'use client';
import { createEvent, updateEvent } from '@/lib/actions/event.actions';
import { formatDateTimeLocal } from '@/lib/utils';
import type { ActionState } from '@/lib/run-action';
import { eventSchema, EventSchema } from '@/lib/schemas';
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
  description: string;
  startTime: Date;
  endTime: Date;
  classId: number;
};

type ClassProps = { name: string; id: number };

const EventForm = ({
  data,
  type,
  setOpen,
  classes,
}: {
  data?: DataProps;
  type: 'create' | 'update';
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  classes?: ClassProps[];
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EventSchema>({
    resolver: zodResolver(eventSchema),
    defaultValues: data
      ? {
          id: data.id,
          title: data.title,
          description: data.description,
          startTime: data.startTime
            ? formatDateTimeLocal(data.startTime)
            : ('' as any),
          endTime: data.endTime
            ? formatDateTimeLocal(data.endTime)
            : ('' as any),
          classId: data.classId,
        }
      : {},
  });

  const [state, formAction] = useActionState<ActionState, EventSchema>(
    type === 'create' ? createEvent : updateEvent,
    { success: false, error: false }
  );

  const [isPending, startPendingTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
      toast.success(
        `Event has been ${type === 'create' ? 'created' : 'updated'} successfully!`
      );
    }
    if (state.error) {
      toast.error(
        state.message ??
          `Error ${type === 'create' ? 'creating' : 'updating'} event!`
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

      <SectionHeader label="Event details" />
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
            placeholder="e.g. Sports Day"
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
          <Label htmlFor="classId">
            Class <span className="font-normal text-muted">(optional)</span>
          </Label>
          <select
            id="classId"
            className={inputCls(!!errors.classId)}
            {...register('classId')}
          >
            <option value="">All classes</option>
            {classes?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <ErrorMsg msg={errors.classId?.message?.toString()} />
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="description" required>
            Description
          </Label>
          <textarea
            id="description"
            className={`${inputCls(!!errors.description)} resize-none`}
            rows={4}
            {...register('description')}
            placeholder="Enter event description…"
          />
          <ErrorMsg msg={errors.description?.message} />
        </div>
      </div>

      <div className="h-8 shrink-0" />
      <SubmitButton pending={isPending} type={type} noun="event" />
    </form>
  );
};

export default EventForm;
