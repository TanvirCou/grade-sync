import { isClerkAPIResponseError } from '@clerk/nextjs/errors';
import { Prisma } from '@prisma/client';

// An error whose message is safe to show to the user.
export class ActionError extends Error {}

const STILL_USED = 'Other records still depend on this one. Remove them first.';
const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

export const getErrorMessage = (err: unknown, isDelete = false): string => {
  if (err instanceof ActionError) return err.message;

  if (isClerkAPIResponseError(err)) {
    const first = err.errors[0];
    return first?.longMessage || first?.message || GENERIC_MESSAGE;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002': {
        const target = err.meta?.target;
        const fields = Array.isArray(target) ? target.join(', ') : 'value';
        return `This ${fields} is already in use.`;
      }
      case 'P2003':
        return isDelete ? STILL_USED : 'A selected record does not exist.';
      case 'P2014':
        return 'This change would leave a linked record without a required value.';
      case 'P2025':
        return 'Record not found, or you do not have access to it.';
    }
  }

  // PostgreSQL 18 has its own code for this, which Prisma does not know yet.
  if (
    isDelete &&
    err instanceof Prisma.PrismaClientUnknownRequestError &&
    err.message.includes('23001')
  ) {
    return STILL_USED;
  }

  return GENERIC_MESSAGE;
};
