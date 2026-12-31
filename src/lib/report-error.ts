// Sentry is loaded only when NEXT_PUBLIC_SENTRY_DSN is set. School records are
// personal, so everything that could carry them is switched off.
const DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

let sentry: Promise<typeof import('@sentry/nextjs')> | undefined;

export const startErrorReporting = () => {
  if (!DSN) return undefined;
  sentry ??= import('@sentry/nextjs').then((module) => {
    module.init({
      dsn: DSN,
      dataCollection: {
        userInfo: false,
        cookies: false,
        httpHeaders: false,
        httpBodies: [],
        urlQueryParams: false,
        genAI: { inputs: false, outputs: false },
        databaseQueryData: false,
        stackFrameVariables: false,
      },
    });
    return module;
  });
  return sentry;
};

/** Writes the error to the log, and to Sentry when it is set up. */
export const reportError = async (err: unknown) => {
  console.error(err);
  try {
    (await startErrorReporting())?.captureException(err);
  } catch (reportingErr) {
    console.error(reportingErr);
  }
};
