import { clerkClient } from '@clerk/nextjs/server';
import type { CurrentUser } from './auth';
import { ActionError } from './errors';
import { prisma } from './prisma';

// A photo can be set in two places: the admin's form (uploaded to Cloudinary)
// and the person's own profile (kept by Clerk). The newest one wins, and both
// the Clerk avatar and our database row end up showing it.

export const UPLOAD_ORIGIN = 'https://res.cloudinary.com/';
const CLERK_ORIGIN = 'https://img.clerk.com/';

export const downloadPhoto = async (url: string): Promise<Blob> => {
  // Only our own upload host, so the server cannot be sent anywhere else.
  if (!url.startsWith(UPLOAD_ORIGIN)) {
    throw new ActionError('Please upload the photo again.');
  }

  const failed = 'Could not read the photo. Please upload it again.';
  let response: Response;
  try {
    response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw new ActionError(failed);
  }
  if (!response.ok) throw new ActionError(failed);
  return response.blob();
};

export type PhotoSync = 'unchanged' | 'database' | 'clerk';

/** Brings the signed-in person's two photos in line; says which side changed. */
export const syncPhoto = async ({
  id,
  role,
}: CurrentUser): Promise<PhotoSync> => {
  if (role !== 'student' && role !== 'teacher') return 'unchanged';

  const where = { where: { id }, select: { img: true } };
  const row =
    role === 'student'
      ? await prisma.student.findUnique(where)
      : await prisma.teacher.findUnique(where);
  if (!row) return 'unchanged';

  const { users } = await clerkClient();
  const user = await users.getUser(id);

  // A form photo that Clerk never received, from before the two were linked.
  if (!user.hasImage && row.img?.startsWith(UPLOAD_ORIGIN)) {
    await users.updateUserProfileImage(id, {
      file: await downloadPhoto(row.img),
    });
    return 'clerk';
  }

  // Removing the photo in the profile removes our copy of it as well.
  const removed = !user.hasImage && row.img?.startsWith(CLERK_ORIGIN);
  const img = user.hasImage ? user.imageUrl : removed ? null : row.img;
  if (img === row.img) return 'unchanged';

  const change = { where: { id }, data: { img } };
  if (role === 'student') await prisma.student.update(change);
  else await prisma.teacher.update(change);
  return 'database';
};

/** Adds Clerk photos to people whose table has no photo of its own. */
export const withClerkPhotos = async <Row extends { id: string }>(
  rows: Row[]
): Promise<(Row & { img?: string })[]> => {
  if (rows.length === 0) return rows;
  try {
    const { users } = await clerkClient();
    const { data } = await users.getUserList({
      userId: rows.map((row) => row.id),
      limit: rows.length,
    });
    const photos = new Map(
      data.filter((user) => user.hasImage).map((u) => [u.id, u.imageUrl])
    );
    return rows.map((row) => ({ ...row, img: photos.get(row.id) }));
  } catch (err) {
    // Initials are shown instead; a list must not fail over a photo.
    console.error('Could not load photos from Clerk', err);
    return rows;
  }
};
