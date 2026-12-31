import { GET as searchParents } from '@/app/api/parents/search/route';
import { GET as searchStudents } from '@/app/api/students/search/route';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { prismaMock, signIn } from './mocks';

describe.each([
  ['students', searchStudents, prismaMock.student],
  ['parents', searchParents, prismaMock.parent],
])('GET /api/%s/search', (name, GET, model) => {
  const call = (query: string) =>
    GET(new NextRequest(`http://localhost/api/${name}/search?${query}`));

  it.each(['q=a', 'id=1'])(
    'returns 401 when signed out (%s)',
    async (query) => {
      expect((await call(query)).status).toBe(401);
      expect(model.findMany).not.toHaveBeenCalled();
      expect(model.findUnique).not.toHaveBeenCalled();
    }
  );

  it.each(['student', 'parent'])('returns 403 to a %s', async (role) => {
    signIn(role);
    expect((await call('q=a')).status).toBe(403);
    expect(model.findMany).not.toHaveBeenCalled();
  });

  it.each(['admin', 'teacher'])('returns matches to a %s', async (role) => {
    signIn(role);
    model.findMany.mockResolvedValue([{ id: '1' }]);
    const response = await call('q=a');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([{ id: '1' }]);
  });
});
