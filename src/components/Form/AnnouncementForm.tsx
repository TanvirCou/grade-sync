'use client';
import {
  createAnnouncement,
  updateAnnouncement,
} from '@/lib/actions/announcement.actions';
import type { ActionState } from '@/lib/run-action';
import { announcementSchema, AnnouncementSchema } from '@/lib/schemas';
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
  date: Date;
  classId: number;
};

type ClassProps = { name: string; id: number };

const AnnouncementForm = ({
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
  } = useForm<AnnouncementSchema>({
    resolver: zodResolver(announcementSchema),
    defaultValues: data
      ? {
          id: data.id,
          title: data.title,
          description: data.description,
          date: data.date.toISOString().split('T')[0] as any,
          classId: data.classId,
        }
      : {},
  });

  const [state, formAction] = useActionState<ActionState, AnnouncementSchema>(
    type === 'create' ? createAnnouncement : updateAnnouncement,
    { success: false, error: false }
  );

  const [isPending, startPendingTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
      toast.success(
        `Announcement has been ${type === 'create' ? 'created' : 'updated'} successfully!`
      );
    }
    if (state.error) {
      toast.error(
        state.message ??
          `Error ${type === 'create' ? 'creating' : 'updating'} announcement!`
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

      <SectionHeader label="Announcement details" />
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
            placeholder="e.g. School closed on Monday"
          />
          <ErrorMsg msg={errors.title?.message} />
        </div>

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
            placeholder="Enter announcement description…"
          />
          <ErrorMsg msg={errors.description?.message} />
        </div>
      </div>

      <div className="h-8 shrink-0" />
      <SubmitButton pending={isPending} type={type} noun="announcement" />
    </form>
  );
};

export default AnnouncementForm;
