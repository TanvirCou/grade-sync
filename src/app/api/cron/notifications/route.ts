import { sendDue } from '@/lib/notifications';
import { reportError } from '@/lib/report-error';
import { timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60;
const STOP_AFTER = 40_000;

const isAllowed = (header: string | null) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
};

// Vercel calls this once a day to retry emails that did not go out.
export const GET = async (request: NextRequest) => {
  if (!isAllowed(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const start = Date.now();
    let sent = 0;
    let tried: number;
    // Every tried email gets a later time or a final state, so this ends.
    do {
      const batch = await sendDue();
      tried = batch.tried;
      sent += batch.sent;
    } while (tried > 0 && Date.now() - start < STOP_AFTER);
    return NextResponse.json({ sent });
  } catch (err) {
    await reportError(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
};
