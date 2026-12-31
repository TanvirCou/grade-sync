import type { Instrumentation } from 'next';

export const register = async () => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { startErrorReporting } = await import('./lib/report-error');
  await startErrorReporting();
};

export const onRequestError: Instrumentation.onRequestError = async (
  ...args
) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { startErrorReporting } = await import('./lib/report-error');
  (await startErrorReporting())?.captureRequestError(...args);
};
