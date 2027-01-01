'use client';

import { SignIn, useSignIn } from '@clerk/nextjs';
import { isClerkAPIResponseError } from '@clerk/nextjs/errors';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import type { DemoRole } from './TimetableScene';

const DEMO_ROLES: { role: DemoRole; label: string }[] = [
  { role: 'admin', label: 'Admin' },
  { role: 'teacher', label: 'Teacher' },
  { role: 'student', label: 'Student' },
  { role: 'parent', label: 'Parent' },
];

const SignInForm = ({
  role,
  onRoleChange,
}: {
  role: DemoRole | null;
  onRoleChange: (role: DemoRole | null) => void;
}) => {
  const { isLoaded, signIn, setActive } = useSignIn();
  const pathname = usePathname();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [useClerkForm, setUseClerkForm] = useState(false);

  // Clerk's own screens handle everything beyond username and password, such
  // as a second factor, a reset, or returning from another provider.
  if (useClerkForm || pathname !== '/sign-in') {
    return <SignIn />;
  }

  const chooseRole = (next: DemoRole) => {
    onRoleChange(next);
    setUsername(`testing${next}`);
    setPassword(`${next}1234`);
    setError('');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isLoaded) return;

    setPending(true);
    setError('');
    try {
      const attempt = await signIn.create({ identifier: username, password });
      if (attempt.status === 'complete') {
        await setActive({ session: attempt.createdSessionId });
        // Full navigation ensures the new Clerk session cookie reaches middleware immediately.
        window.location.assign(role ? `/${role}` : '/');
        return;
      }
      setUseClerkForm(true);
    } catch (err) {
      setError(
        isClerkAPIResponseError(err)
          ? (err.errors[0]?.longMessage ?? 'Check your username and password.')
          : 'Could not reach the sign-in service. Try again.'
      );
    }
    setPending(false);
  };

  return (
    <div className="w-full max-w-[25rem] rounded-3xl bg-white/[0.88] p-6 text-ink ring-1 ring-white/50 backdrop-blur-xl sm:p-8">
      <h2 className="text-xl font-semibold tracking-tight">Sign in</h2>

      <fieldset className="mt-5">
        <legend className="mb-2 text-[13px] text-muted">
          Look around with a demo account
        </legend>
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-brand-deep/[0.08] p-1">
          {DEMO_ROLES.map((item) => (
            <button
              key={item.role}
              type="button"
              aria-pressed={role === item.role}
              onClick={() => chooseRole(item.role)}
              className={`h-9 rounded-lg text-[13px] font-medium transition-colors ${
                role === item.role
                  ? 'bg-brand text-white'
                  : 'text-ink hover:bg-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </fieldset>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <div>
          <label htmlFor="username" className="mb-1.5 block font-medium">
            Username
          </label>
          <input
            id="username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            required
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              onRoleChange(null);
            }}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block font-medium">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="field pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="icon-btn absolute right-1 top-1/2 -translate-y-1/2"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-brick-tint px-3 py-2.5 text-[13px] text-brick-deep"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!isLoaded || pending}
          className="btn btn-primary mt-1 h-11"
        >
          {pending && (
            <LoaderCircle size={17} className="animate-spin" aria-hidden />
          )}
          {pending ? 'Signing in' : 'Sign in'}
        </button>
      </form>

      <button
        type="button"
        onClick={() => setUseClerkForm(true)}
        className="text-link mt-5"
      >
        Trouble signing in?
      </button>
    </div>
  );
};

export default SignInForm;
