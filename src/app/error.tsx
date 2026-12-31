'use client'; // Error boundaries must be Client Components

import { reportError } from '@/lib/report-error';
import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void reportError(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        This page could not load
      </h1>
      <p className="mt-2 max-w-sm leading-relaxed text-muted">
        Something failed while loading it. Try again in a moment.
      </p>
      <button className="btn btn-primary mt-6" onClick={() => reset()}>
        Try again
      </button>
    </div>
  );
}
