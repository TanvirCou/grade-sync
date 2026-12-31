import { beforeEach, vi } from 'vitest';
import { clerkUsers, prismaMock, resetMocks } from './mocks';

// No test may reach a real database or Clerk.
vi.mock('@/lib/prisma', () => ({ prisma: prismaMock }));
vi.mock('@clerk/nextjs/server', async () => {
  const { session } = await import('./mocks');
  return {
    auth: async () => session.current,
    clerkClient: async () => ({ users: clerkUsers }),
  };
});

beforeEach(resetMocks);
