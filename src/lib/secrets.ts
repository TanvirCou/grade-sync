import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from 'node:crypto';
import { ActionError } from './errors';

// Keys typed into Settings are encrypted before they reach the database, so a
// copy of the database alone does not give them away.

const masterKey = () => {
  const secret = process.env.SETTINGS_SECRET || process.env.CLERK_SECRET_KEY;
  if (!secret) throw new ActionError('The server has no SETTINGS_SECRET.');
  return Buffer.from(hkdfSync('sha256', secret, '', 'gradesync-settings', 32));
};

export const encryptSecret = (value: string) => {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', masterKey(), iv);
  const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data]
    .map((part) => part.toString('base64'))
    .join('.');
};

export const decryptSecret = (stored: string) => {
  try {
    const [iv, tag, data] = stored
      .split('.')
      .map((part) => Buffer.from(part, 'base64'));
    const decipher = createDecipheriv('aes-256-gcm', masterKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString(
      'utf8'
    );
  } catch {
    throw new ActionError(
      'The saved key can no longer be read. An admin needs to enter it again in Settings.'
    );
  }
};

export const secretHint = (value: string) => value.slice(-4);
