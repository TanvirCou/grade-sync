import { vi } from 'vitest';

type Session = {
  userId: string | null;
  sessionClaims: { metadata: { role?: string } } | null;
};

export const session: { current: Session } = {
  current: { userId: null, sessionClaims: null },
};

export const signIn = (role: string, userId = `${role}-1`) => {
  session.current = { userId, sessionClaims: { metadata: { role } } };
};

const MODELS = [
  'aiCall',
  'announcement',
  'assignment',
  'attendance',
  'class',
  'event',
  'exam',
  'lesson',
  'notification',
  'parent',
  'reportComment',
  'result',
  'riskAlert',
  'setting',
  'student',
  'subject',
  'teacher',
] as const;

const createModel = () => ({
  create: vi.fn(),
  createMany: vi.fn(),
  update: vi.fn(),
  updateMany: vi.fn(),
  upsert: vi.fn(),
  delete: vi.fn(),
  deleteMany: vi.fn(),
  findFirst: vi.fn(),
  findUnique: vi.fn(),
  findUniqueOrThrow: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
  groupBy: vi.fn(),
});

type Models = Record<(typeof MODELS)[number], ReturnType<typeof createModel>>;

const models = Object.fromEntries(
  MODELS.map((name) => [name, createModel()])
) as Models;

export const prismaMock = { ...models, $transaction: vi.fn() };

export const clerkUsers = {
  createUser: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn(),
  getUser: vi.fn(),
  getUserList: vi.fn(),
  updateUserProfileImage: vi.fn(),
};

export const allMocks = () => [
  ...Object.values(models).flatMap((model) => Object.values(model)),
  ...Object.values(clerkUsers),
];

export const resetMocks = () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  session.current = { userId: null, sessionClaims: null };
  allMocks().forEach((mock) => mock.mockReset());
  prismaMock.$transaction.mockReset();
  prismaMock.$transaction.mockImplementation(async (run) => run(prismaMock));
  clerkUsers.createUser.mockResolvedValue({ id: 'user_new' });
  clerkUsers.getUserList.mockResolvedValue({ data: [] });
};

export const initialState = { success: false, error: false };

export const idForm = (id: string | number) => {
  const form = new FormData();
  form.set('id', String(id));
  return form;
};
