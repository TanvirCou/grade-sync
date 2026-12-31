import { AiFeature, Setting } from '@prisma/client';
import { CurrentUser } from '../auth';
import { ActionError } from '../errors';
import { prisma } from '../prisma';
import { decryptSecret } from '../secrets';
import { AiReply, AiRequest, callProvider } from './providers';

const HOUR = 60 * 60 * 1000;
export const CALLS_PER_PERSON_PER_HOUR = 30;

export const getSettings = () =>
  prisma.setting.findUnique({ where: { id: 1 } });

export const hasAi = (settings: Setting | null) =>
  Boolean(settings?.aiProvider && settings.aiKey && settings.aiModel);

export const isAiReady = async () => hasAi(await getSettings());

const PER_MILLION = 1_000_000;

const costOf = (settings: Setting, reply: AiReply) =>
  settings.aiInputPrice === null || settings.aiOutputPrice === null
    ? null
    : (reply.inputTokens * settings.aiInputPrice +
        reply.outputTokens * settings.aiOutputPrice) /
      PER_MILLION;

/** The only way to reach an AI service: checks the limits and logs the use. */
export const askAi = async (
  feature: AiFeature,
  user: CurrentUser,
  request: AiRequest
): Promise<AiReply> => {
  const settings = await getSettings();
  if (!settings?.aiProvider || !settings.aiKey || !settings.aiModel) {
    throw new ActionError(
      'AI is not set up yet. An admin can add a key in Settings.'
    );
  }

  const key = decryptSecret(settings.aiKey);
  const { aiProvider: provider, aiModel: model } = settings;

  // Logged before the request, so requests sent at the same time count too.
  const call = await prisma.aiCall.create({
    data: { feature, provider, model, userId: user.id },
  });

  const now = Date.now();
  const [today, mine] = await Promise.all([
    prisma.aiCall.count({
      where: { createdAt: { gte: new Date(now - 24 * HOUR) } },
    }),
    prisma.aiCall.count({
      where: { userId: user.id, createdAt: { gte: new Date(now - HOUR) } },
    }),
  ]);
  if (today > settings.aiDailyLimit || mine > CALLS_PER_PERSON_PER_HOUR) {
    // Refused requests must not keep the limit full.
    await prisma.aiCall.delete({ where: { id: call.id } });
    throw new ActionError(
      today > settings.aiDailyLimit
        ? 'The school has used all its AI requests for the last 24 hours.'
        : 'You have asked a lot in the last hour. Try again a little later.'
    );
  }

  const finish = (reply?: AiReply) =>
    prisma.aiCall.update({
      where: { id: call.id },
      data: {
        milliseconds: Date.now() - now,
        ...(reply && {
          ok: true,
          inputTokens: reply.inputTokens,
          outputTokens: reply.outputTokens,
          cost: costOf(settings, reply),
        }),
      },
    });

  let reply: AiReply;
  try {
    reply = await callProvider({ provider, key }, model, request);
  } catch (err) {
    await finish();
    throw err;
  }
  await finish(reply);
  return reply;
};
