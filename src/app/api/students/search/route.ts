import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'admin' && user.role !== 'teacher') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') ?? '';
  const id = searchParams.get('id');

  // Exact lookup by ID
  if (id) {
    const student = await prisma.student.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        name: true,
        surname: true,
        img: true,
      },
    });
    return NextResponse.json(student ? [student] : []);
  }

  // Search by username / name / surname
  const students = await prisma.student.findMany({
    where: {
      OR: [
        { username: { contains: q, mode: 'insensitive' } },
        { name: { contains: q, mode: 'insensitive' } },
        { surname: { contains: q, mode: 'insensitive' } },
      ],
    },
    select: {
      id: true,
      username: true,
      name: true,
      surname: true,
      img: true,
    },
    take: 10,
  });

  return NextResponse.json(students);
}
