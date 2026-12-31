'use client';

import { reportError } from '@/lib/report-error';
import { useEffect } from 'react';
import './globals.css';

// Shown when the root layout itself fails, so it brings its own page.
const GlobalError = ({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) => {
  useEffect(() => {
    void reportError(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          GradeSync could not load
        </h1>
        <button className="btn btn-primary mt-6" onClick={() => reset()}>
          Try again
        </button>
      </body>
    </html>
  );
};

export default GlobalError;
