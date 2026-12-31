import { requirePage } from '@/lib/page-access';
import { routeAccessMap } from '@/lib/settings';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { allMocks, session, signIn } from './mocks';

const ROOT = 'src/app/(dashboard)';
const pages = readdirSync(ROOT, { recursive: true, encoding: 'utf8' })
  .map((file) => file.replaceAll('\\', '/'))
  // The profile page only shows Clerk's own form for the signed-in person.
  .filter((file) => file.endsWith('page.tsx') && !file.startsWith('profile/'));

const routeOf = (file: string) => {
  const path = `/${file.replace('/page.tsx', '')}`;
  if (path.endsWith('/[id]')) return path.replace('[id]', '(.*)');
  return path.startsWith('/list/') ? path : `${path}(.*)`;
};

const props = {
  params: Promise.resolve({ id: 'x' }),
  searchParams: Promise.resolve({}),
};

it('finds the pages', () => expect(pages.length).toBe(23));

describe.each(pages)('%s', (file) => {
  const route = routeOf(file);

  it('names its own route', () => {
    const used = [
      ...readFileSync(join(ROOT, file), 'utf8').matchAll(
        /requirePage\('([^']+)'\)/g
      ),
    ].map((match) => match[1]);
    expect(new Set(used)).toEqual(new Set([route]));
  });

  // The middleware does not run here, as when somebody gets past it.
  it('reads nothing for people who may not open it', async () => {
    const page = await import(/* @vite-ignore */ `../${ROOT}/${file}`);
    const refused = ['admin', 'teacher', 'student', 'parent', 'other'].filter(
      (role) => !routeAccessMap[route].includes(role)
    );

    for (const role of [null, ...refused]) {
      if (role) signIn(role);
      else session.current = { userId: null, sessionClaims: null };

      for (const open of [page.default, page.generateMetadata]) {
        if (open) await expect(open(props)).rejects.toThrow(/404|NOT_FOUND/);
      }
    }
    allMocks().forEach((mock) => expect(mock).not.toHaveBeenCalled());
  });
});

it('opens a page for the right role only', async () => {
  signIn('teacher');
  expect(await requirePage('/list/students')).toMatchObject({
    role: 'teacher',
  });
  await expect(requirePage('/not-on-the-list')).rejects.toThrow();
});
