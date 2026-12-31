import { syncMyPhoto } from '@/lib/actions/photo.actions';
import { createStudent, updateStudent } from '@/lib/actions/student.actions';
import { withClerkPhotos } from '@/lib/photos';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clerkUsers, initialState, prismaMock, signIn } from './mocks';

const FORM_PHOTO = 'https://res.cloudinary.com/school/image/upload/a.jpg';
const CLERK_PHOTO = 'https://img.clerk.com/abc';

const input = {
  id: 'user_1',
  username: 'rahim',
  password: 'new-password',
  name: 'Rahim',
  surname: 'Uddin',
  email: null,
  phone: null,
  address: 'Dhaka',
  bloodType: 'O+',
  birthday: new Date('2015-01-01'),
  sex: 'MALE' as const,
  gradeId: 1,
  classId: 1,
  parentId: 'parent_1',
  img: FORM_PHOTO,
};

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => new Response('photo'));
  vi.stubGlobal('fetch', fetchMock);
  prismaMock.class.findUnique.mockResolvedValue({
    gradeId: 1,
    capacity: 20,
    _count: { students: 3 },
  });
  prismaMock.student.findUniqueOrThrow.mockResolvedValue({
    classId: 1,
    gradeId: 1,
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('a photo from the form', () => {
  beforeEach(() => signIn('admin'));

  it('goes to Clerk when a person is edited', async () => {
    const state = await updateStudent(initialState, input);
    expect(state.success).toBe(true);
    const [id, { file }] = clerkUsers.updateUserProfileImage.mock.calls[0];
    expect(id).toBe('user_1');
    expect(await file.text()).toBe('photo');
  });

  it('goes to Clerk when a person is added', async () => {
    await createStudent(initialState, input);
    expect(clerkUsers.updateUserProfileImage.mock.calls[0][0]).toBe('user_new');
  });

  it('is left alone when no new photo was chosen', async () => {
    await updateStudent(initialState, { ...input, img: undefined });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(clerkUsers.updateUserProfileImage).not.toHaveBeenCalled();
  });

  it('changes nothing when Clerk refuses it', async () => {
    clerkUsers.updateUserProfileImage.mockRejectedValue(new Error('bad'));
    const state = await updateStudent(initialState, input);
    expect(state.success).toBe(false);
    expect(clerkUsers.updateUser).not.toHaveBeenCalled();
    await expect(
      prismaMock.$transaction.mock.results[0].value
    ).rejects.toThrow();
  });

  it('does not lose a new person over a photo', async () => {
    clerkUsers.updateUserProfileImage.mockRejectedValue(new Error('bad'));
    const state = await createStudent(initialState, input);
    expect(state.success).toBe(true);
    expect(clerkUsers.deleteUser).not.toHaveBeenCalled();
  });

  it('is never fetched from another host', async () => {
    const img = 'https://res.cloudinary.com.evil.test/a.jpg';
    const state = await updateStudent(initialState, { ...input, img });
    expect(state.success).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('a photo from My profile', () => {
  const setUp = (img: string | null, hasImage: boolean) => {
    prismaMock.teacher.findUnique.mockResolvedValue({ img });
    clerkUsers.getUser.mockResolvedValue({ hasImage, imageUrl: CLERK_PHOTO });
  };
  const saved = () => prismaMock.teacher.update.mock.calls[0]?.[0];

  beforeEach(() => signIn('teacher'));

  it.each([null, FORM_PHOTO, 'https://img.clerk.com/old'])(
    'replaces %s in the database',
    async (img) => {
      setUp(img, true);
      expect(await syncMyPhoto()).toBe('database');
      expect(saved()).toEqual({
        where: { id: 'teacher-1' },
        data: { img: CLERK_PHOTO },
      });
    }
  );

  it('writes nothing when both already match', async () => {
    setUp(CLERK_PHOTO, true);
    expect(await syncMyPhoto()).toBe('unchanged');
    expect(saved()).toBeUndefined();
  });

  it('is cleared from the database when removed', async () => {
    setUp(CLERK_PHOTO, false);
    expect(await syncMyPhoto()).toBe('database');
    expect(saved().data).toEqual({ img: null });
  });

  it('is filled from an older form photo when Clerk has none', async () => {
    setUp(FORM_PHOTO, false);
    expect(await syncMyPhoto()).toBe('clerk');
    expect(clerkUsers.updateUserProfileImage).toHaveBeenCalledOnce();
    expect(saved()).toBeUndefined();
  });

  it('does nothing when signed out', async () => {
    signIn('');
    expect(await syncMyPhoto()).toBe('unchanged');
    expect(clerkUsers.getUser).not.toHaveBeenCalled();
  });
});

describe('photos of parents', () => {
  it('come from Clerk, without its default pictures', async () => {
    clerkUsers.getUserList.mockResolvedValue({
      data: [
        { id: 'a', hasImage: true, imageUrl: CLERK_PHOTO },
        { id: 'b', hasImage: false, imageUrl: 'https://img.clerk.com/default' },
      ],
    });
    const rows = await withClerkPhotos([{ id: 'a' }, { id: 'b' }]);
    expect(rows.map((row) => row.img)).toEqual([CLERK_PHOTO, undefined]);
  });

  it('are skipped when Clerk is down', async () => {
    clerkUsers.getUserList.mockRejectedValue(new Error('down'));
    expect(await withClerkPhotos([{ id: 'a' }])).toEqual([{ id: 'a' }]);
  });
});
