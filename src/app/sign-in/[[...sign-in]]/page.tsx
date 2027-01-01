'use client';

import Logo from '@/components/ui/Logo';
import { useUser } from '@clerk/nextjs';
import { useEffect, useState } from 'react';
import SignInForm from './SignInForm';
import TimetableScene, { type DemoRole } from './TimetableScene';

const CAPTIONS: Record<DemoRole, string> = {
  admin: 'Admins see every class, teacher and record in the school.',
  teacher: 'Teachers see their own lessons, and mark attendance and results.',
  student: 'Students see their week, what is due next and how they are doing.',
  parent: 'Parents follow each child: their day, attendance and results.',
};

export default function Page() {
  const { isLoaded, user } = useUser();
  const [role, setRole] = useState<DemoRole | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    const userRole = user?.publicMetadata.role;
    if (userRole) window.location.assign(`/${userRole}`);
  }, [isLoaded, user]);

  return (
    <main className="on-dark relative min-h-screen overflow-hidden bg-brand-deep text-white lg:h-dvh">
      <div className="relative z-10 flex min-h-screen flex-col gap-6 p-5 sm:p-8 lg:h-full lg:min-h-0 lg:w-[calc(100%-29rem)] lg:gap-6 lg:p-10 lg:pr-0">
        <p className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
          <Logo size={34} onDark />
          GradeSync
        </p>

        <div>
          <h1 className="max-w-2xl text-balance text-3xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
            The whole school week, on one timetable
          </h1>
          <p className="mt-4 min-h-10 max-w-lg text-[15px] leading-relaxed text-white/75">
            {role
              ? CAPTIONS[role]
              : 'Lessons, attendance, exams and results for admins, teachers, students and parents.'}
          </p>
        </div>

        {/* On large screens the week runs on behind the glass panel. */}
        <div className="relative hidden min-h-0 flex-1 lg:block lg:w-[calc(100%+26rem)]">
          <TimetableScene role={role} />
        </div>

        <div className="relative z-20 flex justify-center text-ink lg:fixed lg:inset-y-0 lg:right-12 lg:w-[25rem] lg:items-center">
          <SignInForm role={role} onRoleChange={setRole} />
        </div>
      </div>
    </main>
  );
}
