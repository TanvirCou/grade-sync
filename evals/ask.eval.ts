import { AiProvider } from '@prisma/client';
import { callProvider } from '@/lib/ai/providers';
import { askPrompt } from '@/lib/ask/questions';
import { toolsFor } from '@/lib/ask/tools';
import type { Role } from '@/lib/auth';
import { expect, it } from 'vitest';
import questions from './questions.json';

// Asks a real model every question and counts how often it picks the right
// function with the right filters. It costs a little, so it is not part of
// "npm test". See "Checking the AI" in the README.

type Question = {
  role: Role;
  q: string;
  tool: string | null;
  input?: Record<string, unknown>;
};

const { EVAL_PROVIDER, EVAL_MODEL, EVAL_KEY } = process.env;
const AT_ONCE = 4;

const normal = (value: unknown) =>
  String(value)
    .toLowerCase()
    .replace(/^(class|grade)\s+/, '');

const isRight = (
  expected: Question,
  got?: { name: string; input: unknown }
) => {
  if (!expected.tool) return !got;
  if (got?.name !== expected.tool) return false;

  const input = Object.fromEntries(
    Object.entries((got.input ?? {}) as Record<string, unknown>).filter(
      // "At least 1 day" says the same as no limit at all.
      ([key, value]) =>
        value !== null && value !== '' && !(key === 'minDays' && value === 1)
    )
  );
  const wanted = expected.input ?? {};
  return (
    Object.keys(input).length === Object.keys(wanted).length &&
    Object.entries(wanted).every(
      ([key, value]) => normal(input[key]) === normal(value)
    )
  );
};

it('picks the right function', { timeout: 10 * 60 * 1000 }, async () => {
  if (!EVAL_PROVIDER || !EVAL_MODEL || !EVAL_KEY) {
    throw new Error('Set EVAL_PROVIDER, EVAL_MODEL and EVAL_KEY first.');
  }
  const access = { provider: EVAL_PROVIDER as AiProvider, key: EVAL_KEY };
  const waiting = [...(questions as Question[])];
  const wrong: string[] = [];
  const failed: string[] = [];

  const work = async () => {
    for (let item = waiting.shift(); item; item = waiting.shift()) {
      try {
        const { tool } = await callProvider(access, EVAL_MODEL, {
          ...askPrompt(item.role, item.q),
          tools: toolsFor(item.role),
        });
        if (!isRight(item, tool)) {
          wrong.push(`${item.q}\n    got ${JSON.stringify(tool ?? 'NONE')}`);
        }
      } catch (err) {
        failed.push(`${item.q}\n    ${(err as Error).message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));

  const right = questions.length - wrong.length - failed.length;
  console.log(`${EVAL_MODEL}: ${right} of ${questions.length} right`);
  if (wrong.length) console.log(`Wrong:\n  ${wrong.join('\n  ')}`);
  if (failed.length) console.log(`No answer:\n  ${failed.join('\n  ')}`);
  expect(failed, 'some questions got no answer').toEqual([]);
});
