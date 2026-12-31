import { auth } from '@clerk/nextjs/server';
import { ActionError } from './errors';

export type Role = 'admin' | 'teacher' | 'student' | 'parent';

export type CurrentUser = { id: string; role: Role };

export const getCurrentUser = async (): Promise<CurrentUser | null> => {
  const { sessionClaims, userId } = await auth();
  const role = (sessionClaims?.metadata as { role?: Role })?.role;

  if (!userId || !role) return null;

  return { id: userId, role };
};

// Server actions are public endpoints: hiding a button does not protect them.
export const requireRole = async (...roles: Role[]): Promise<CurrentUser> => {
  const user = await getCurrentUser();

  if (!user) throw new ActionError('Please sign in first.');
  if (!roles.includes(user.role)) {
    throw new ActionError('You do not have permission to do this.');
  }

  return user;
};
