'use client';

import { startErrorReporting } from '@/lib/report-error';
import { useEffect } from 'react';

/** Starts error reporting in the browser when it is set up. */
const ErrorWatch = () => {
  useEffect(() => {
    void startErrorReporting();
  }, []);
  return null;
};

export default ErrorWatch;
