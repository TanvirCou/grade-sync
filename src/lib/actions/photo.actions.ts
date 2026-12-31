'use server';

import { getCurrentUser } from '../auth';
import { type PhotoSync, syncPhoto } from '../photos';

export const syncMyPhoto = async (): Promise<PhotoSync> => {
  const user = await getCurrentUser();
  if (!user) return 'unchanged';

  try {
    return await syncPhoto(user);
  } catch (err) {
    // Nothing the person can act on; it is tried again on the next visit.
    console.error(`Could not sync the photo of ${user.id}`, err);
    return 'unchanged';
  }
};
