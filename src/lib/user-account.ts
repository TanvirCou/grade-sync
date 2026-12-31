import { clerkClient } from '@clerk/nextjs/server';
import { isClerkAPIResponseError } from '@clerk/nextjs/errors';
import { Prisma } from '@prisma/client';
import { Role } from './auth';
import { ActionError } from './errors';
import { downloadPhoto } from './photos';
import { prisma } from './prisma';

// A person lives in two places: the Clerk login and our database row. These
// helpers keep both in step, so a failure on one side undoes the other.

type Account = {
  username: string;
  password?: string;
  name: string;
  surname: string;
  /** Only set when the form has a new photo. */
  img?: string;
};

// Clerk is called inside the transaction, so allow for a slow response.
const TRANSACTION_OPTIONS = { timeout: 15_000 };

export const createAccount = async (
  account: Account,
  role: Role,
  saveRow: (id: string) => Promise<unknown>
) => {
  if (!account.password) throw new ActionError('Password is required!');

  const client = await clerkClient();
  const user = await client.users.createUser({
    username: account.username,
    password: account.password,
    firstName: account.name,
    lastName: account.surname,
    publicMetadata: { role },
  });

  try {
    await saveRow(user.id);
  } catch (err) {
    try {
      await client.users.deleteUser(user.id);
    } catch (cleanupErr) {
      console.error(`Could not remove Clerk user ${user.id}`, cleanupErr);
    }
    throw err;
  }

  if (account.img) {
    try {
      const file = await downloadPhoto(account.img);
      await client.users.updateUserProfileImage(user.id, { file });
    } catch (err) {
      // The person exists now; the photo is sent again when they sign in.
      console.error(`Could not send the photo of ${user.id} to Clerk`, err);
    }
  }
};

export const updateAccount = async (
  id: string,
  account: Account,
  updateRow: (tx: Prisma.TransactionClient) => Promise<unknown>
) => {
  const client = await clerkClient();
  const file = account.img ? await downloadPhoto(account.img) : undefined;

  await prisma.$transaction(async (tx) => {
    await updateRow(tx);
    if (file) await client.users.updateUserProfileImage(id, { file });
    // The password is stored by Clerk only.
    await client.users.updateUser(id, {
      username: account.username,
      ...(account.password ? { password: account.password } : {}),
      firstName: account.name,
      lastName: account.surname,
    });
  }, TRANSACTION_OPTIONS);
};

export const deleteAccount = async (
  id: string,
  deleteRow: (tx: Prisma.TransactionClient) => Promise<unknown>
) => {
  const client = await clerkClient();

  await prisma.$transaction(async (tx) => {
    await deleteRow(tx);
    try {
      await client.users.deleteUser(id);
    } catch (err) {
      // Seeded people have no Clerk login, so there is nothing to remove.
      if (!isClerkAPIResponseError(err) || err.status !== 404) throw err;
    }
  }, TRANSACTION_OPTIONS);
};
