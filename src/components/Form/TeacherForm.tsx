'use client';
import { createTeacher, updateTeacher } from '@/lib/actions/teacher.actions';
import type { ActionState } from '@/lib/run-action';
import { teacherSchema, TeacherSchema } from '@/lib/schemas';
import {
  ErrorMsg,
  inputCls,
  Label,
  SectionHeader,
  SubmitButton,
} from './fields';
import ChoiceGroup from './ChoiceGroup';
import { zodResolver } from '@hookform/resolvers/zod';
import { Subject } from '@prisma/client';
import { CldUploadWidget } from 'next-cloudinary';
import { ImageUp } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, {
  startTransition,
  useActionState,
  useEffect,
  useState,
  useTransition,
} from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';

type subjectsProps = { id: number; name: string };

type DataProps = {
  id: string;
  username: string;
  email: string;
  password: string;
  name: string;
  surname: string;
  phone: string;
  address: string;
  bloodType: string;
  birthday: Date;
  sex: string;
  img: string;
  subjects: Subject[];
};

const TeacherForm = ({
  data,
  type,
  setOpen,
  subjects,
}: {
  data?: DataProps;
  type: 'create' | 'update';
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  subjects?: subjectsProps[];
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TeacherSchema>({
    resolver: zodResolver(teacherSchema),
    defaultValues: data
      ? {
          id: data.id,
          username: data.username,
          name: data.name,
          surname: data.surname,
          email: data.email || '',
          phone: data.phone || '',
          address: data.address,
          bloodType: data.bloodType,
          sex: data.sex as 'MALE' | 'FEMALE',
          birthday: data.birthday.toISOString().split('T')[0] as any,
          subjects: data.subjects.map((s) => String(s.id)),
        }
      : { subjects: [] },
  });

  const [img, setImg] = useState<any>();
  const [isPending, startPendingTransition] = useTransition();

  const [state, formAction] = useActionState<ActionState, TeacherSchema>(
    type === 'create' ? createTeacher : updateTeacher,
    { success: false, error: false }
  );

  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
      toast.success(
        `Teacher ${type === 'create' ? 'created' : 'updated'} successfully!`
      );
    }
    if (state.error) {
      toast.error(
        state.message ??
          'Something went wrong! Please check the fields and try again.'
      );
    }
  }, [state, setOpen, router, type]);

  const onSubmit = handleSubmit((formData) => {
    startPendingTransition(() => {
      startTransition(() => {
        formAction({ ...formData, img: img?.secure_url });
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
            placeholder="e.g. john_doe"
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
            placeholder="john@school.edu"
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
          <Label htmlFor="phone">Phone</Label>
          <input
            id="phone"
            className={inputCls(!!errors.phone)}
            type="text"
            {...register('phone')}
            placeholder="+1 234 567 8900"
          />
          <ErrorMsg msg={errors.phone?.message} />
        </div>

        <div>
          <Label htmlFor="address" required>
            Address
          </Label>
          <input
            id="address"
            className={inputCls(!!errors.address)}
            type="text"
            {...register('address')}
            placeholder="Street, City"
          />
          <ErrorMsg msg={errors.address?.message} />
        </div>

        <div>
          <Label htmlFor="bloodType" required>
            Blood type
          </Label>
          <input
            id="bloodType"
            className={inputCls(!!errors.bloodType)}
            type="text"
            {...register('bloodType')}
            placeholder="e.g. A+, O-"
          />
          <ErrorMsg msg={errors.bloodType?.message} />
        </div>

        <div>
          <Label htmlFor="birthday" required>
            Birthday
          </Label>
          <input
            id="birthday"
            className={inputCls(!!errors.birthday)}
            type="date"
            {...register('birthday')}
            defaultValue={data?.birthday.toISOString().split('T')[0]}
          />
          <ErrorMsg msg={errors.birthday?.message?.toString()} />
        </div>

        <div>
          <Label htmlFor="sex" required>
            Sex
          </Label>
          <select
            id="sex"
            className={inputCls(!!errors.sex)}
            {...register('sex')}
          >
            <option value="">Select sex</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
          </select>
          <ErrorMsg msg={errors.sex?.message} />
        </div>
      </div>

      <SectionHeader label="Subjects & photo" />
      <div className="grid gap-5">
        <ChoiceGroup
          legend="Subjects they teach"
          options={(subjects ?? []).map((s) => ({
            value: String(s.id),
            label: s.name,
          }))}
          field={register('subjects')}
          empty="Add a subject first, then assign it here."
        />

        {/* Photo Upload */}
        <div>
          <p className="mb-1.5 text-[13px] font-medium">Profile photo</p>
          <CldUploadWidget
            uploadPreset="grade-sync"
            onSuccess={(res) => setImg(res?.info)}
          >
            {({ open }) => (
              <button
                type="button"
                onClick={() => open()}
                className="btn btn-quiet w-fit"
              >
                <ImageUp size={17} aria-hidden />
                {img ? 'Photo selected' : 'Upload photo'}
              </button>
            )}
          </CldUploadWidget>
        </div>
      </div>

      <div className="h-8 shrink-0" />
      <SubmitButton pending={isPending} type={type} noun="teacher" />
    </form>
  );
};

export default TeacherForm;
