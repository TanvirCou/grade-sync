'use client';
import { createParent, updateParent } from '@/lib/actions/parent.actions';
import type { ActionState } from '@/lib/run-action';
import { parentSchema, ParentSchema } from '@/lib/schemas';
import {
  ErrorMsg,
  inputCls,
  Label,
  SectionHeader,
  SubmitButton,
} from './fields';
import { type Person, PersonSearch } from './PersonSearch';
import { fullName } from '@/lib/utils';
import { X } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import React, {
  startTransition,
  useActionState,
  useEffect,
  useState,
  useTransition,
} from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';

type DataProps = {
  id: string;
  username: string;
  name: string;
  surname: string;
  email: string;
  password: string;
  phone: string;
  address: string;
  students: Person[];
};

const toIds = (people: Person[]) => people.map((p) => p.id).join(',');

const ParentForm = ({
  data,
  type,
  setOpen,
}: {
  data?: DataProps;
  type: 'create' | 'update';
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
}) => {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ParentSchema>({
    resolver: zodResolver(parentSchema),
    defaultValues: data
      ? {
          id: data.id,
          username: data.username,
          name: data.name,
          surname: data.surname,
          email: data.email || '',
          phone: data.phone,
          address: data.address,
          studentsId: data.students.map((s) => s.id).join(','),
        }
      : { studentsId: '' },
  });

  const [children, setChildren] = useState<Person[]>(data?.students ?? []);
  const [isPending, startPendingTransition] = useTransition();

  const [state, formAction] = useActionState<ActionState, ParentSchema>(
    type === 'create' ? createParent : updateParent,
    { success: false, error: false }
  );

  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
      toast.success(
        `Parent ${type === 'create' ? 'created' : 'updated'} successfully!`
      );
    }
    if (state.error) {
      toast.error(
        state.message ??
          'Something went wrong! Please check all fields and try again.'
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
      {data && <input className="hidden" type="text" {...register('id')} />}

      <SectionHeader label="Sign-in details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Label htmlFor="username" required>
            Username
          </Label>
          <input
            id="username"
            className={inputCls(!!errors.username)}
            type="text"
            {...register('username')}
            placeholder="e.g. parent_doe"
          />
          <ErrorMsg msg={errors.username?.message} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <input
            id="email"
            className={inputCls(!!errors.email)}
            type="email"
            {...register('email')}
            placeholder="parent@email.com"
          />
          <ErrorMsg msg={errors.email?.message} />
        </div>
        <div>
          <Label htmlFor="password" required={type === 'create'}>
            {type === 'create' ? 'Password' : 'New password'}
          </Label>
          <input
            id="password"
            className={inputCls(!!errors.password)}
            type="password"
            {...register('password')}
            placeholder={
              type === 'update' ? 'No change' : 'At least 8 characters'
            }
          />
          <ErrorMsg msg={errors.password?.message} />
        </div>
      </div>

      <SectionHeader label="Personal information" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Label htmlFor="name" required>
            First name
          </Label>
          <input
            id="name"
            className={inputCls(!!errors.name)}
            type="text"
            {...register('name')}
            placeholder="First name"
          />
          <ErrorMsg msg={errors.name?.message} />
        </div>
        <div>
          <Label htmlFor="surname" required>
            Last name
          </Label>
          <input
            id="surname"
            className={inputCls(!!errors.surname)}
            type="text"
            {...register('surname')}
            placeholder="Last name"
          />
          <ErrorMsg msg={errors.surname?.message} />
        </div>
        <div>
          <Label htmlFor="phone" required>
            Phone
          </Label>
          <input
            id="phone"
            className={inputCls(!!errors.phone)}
            type="text"
            {...register('phone')}
            placeholder="+1 234 567 8900"
          />
          <ErrorMsg msg={errors.phone?.message} />
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <Label htmlFor="address">Address</Label>
          <input
            id="address"
            className={inputCls(!!errors.address)}
            type="text"
            {...register('address')}
            placeholder="Street, City"
          />
          <ErrorMsg msg={errors.address?.message} />
        </div>
      </div>

      <SectionHeader label="Linked children" />
      <Controller
        name="studentsId"
        control={control}
        render={({ field }) => (
          <div>
            <Label htmlFor="studentsId">Children</Label>
            {children.length > 0 && (
              <ul className="mb-2 flex flex-wrap gap-2">
                {children.map((child) => (
                  <li
                    key={child.id}
                    className="flex items-center rounded-lg bg-brand-tint py-0.5 pl-3 text-[13px] font-medium text-brand-deep"
                  >
                    {fullName(child)}
                    <button
                      type="button"
                      onClick={() => {
                        const next = children.filter((c) => c.id !== child.id);
                        setChildren(next);
                        field.onChange(toIds(next));
                      }}
                      aria-label={`Remove ${fullName(child)}`}
                      className="ml-1 flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/60"
                    >
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <PersonSearch
              id="studentsId"
              kind="students"
              exclude={children.map((child) => child.id)}
              onSelect={(student) => {
                const next = [...children, student];
                setChildren(next);
                field.onChange(toIds(next));
              }}
            />
          </div>
        )}
      />

      <div className="h-8 shrink-0" />
      <SubmitButton pending={isPending} type={type} noun="parent" />
    </form>
  );
};

export default ParentForm;
