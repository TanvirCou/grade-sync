'use server';

import { z } from 'zod';
import { AiProvider } from '@prisma/client';
import { askAi, getSettings } from '../ai';
import { listModels } from '../ai/providers';
import { askPrompt } from '../ask/questions';
import { toolsFor } from '../ask/tools';
import { ActionError } from '../errors';
import { sendAgain } from '../notifications';
import { prisma } from '../prisma';
import { runAction } from '../run-action';
import {
  aiKeySchema,
  AiKeySchema,
  aiSettingsSchema,
  AiSettingsSchema,
  emailSettingsSchema,
  EmailSettingsSchema,
  numericIdSchema,
  removeKeySchema,
} from '../schemas';
import { decryptSecret, encryptSecret, secretHint } from '../secrets';

const save = (data: Parameters<typeof prisma.setting.upsert>[0]['update']) =>
  prisma.setting.upsert({
    where: { id: 1 },
    create: { ...(data as object), id: 1 },
    update: data,
  });

// A saved key belongs to one service and must not be sent to another.
const savedKey = async (provider: AiProvider) => {
  const settings = await getSettings();
  if (!settings?.aiKey || settings.aiProvider !== provider) {
    throw new ActionError('Enter the key for this AI service.');
  }
  return decryptSecret(settings.aiKey);
};

/** Tries a key and returns the models it can use. Nothing is saved. */
export const checkAiKey = async (data: AiKeySchema) =>
  runAction(
    { roles: ['admin'], schema: aiKeySchema, data },
    async ({ aiProvider: provider, aiKey }) => {
      const key = aiKey ?? (await savedKey(provider));
      const models = await listModels({ provider, key });
      if (models.length === 0) {
        throw new ActionError('This key has no models that can be used here.');
      }
      return models;
    }
  );

export const saveAiSettings = async (data: AiSettingsSchema) =>
  runAction(
    { roles: ['admin'], schema: aiSettingsSchema, data },
    async ({ aiKey, ...rest }) => {
      if (!aiKey) await savedKey(rest.aiProvider);
      await save({
        ...rest,
        ...(aiKey && {
          aiKey: encryptSecret(aiKey),
          aiKeyHint: secretHint(aiKey),
        }),
      });
    }
  );

/** One real question to the saved model, to see that everything works. */
export const testAi = async () =>
  runAction(
    { roles: ['admin'], schema: z.object({}), data: {} },
    async (_, user) => {
      const { tool } = await askAi('TEST', user, {
        ...askPrompt('admin', 'Who is absent today?'),
        tools: toolsFor('admin'),
      });
      if (tool?.name !== 'list_absences') {
        throw new ActionError(
          'The model answered, but did not understand a simple question. Choose another model.'
        );
      }
    }
  );

export const saveEmailSettings = async (data: EmailSettingsSchema) =>
  runAction(
    { roles: ['admin'], schema: emailSettingsSchema, data },
    async ({ emailKey, ...rest }) => {
      if (!emailKey && !(await getSettings())?.emailKey) {
        throw new ActionError('Enter the Resend key.');
      }
      await save({
        ...rest,
        ...(emailKey && {
          emailKey: encryptSecret(emailKey),
          emailKeyHint: secretHint(emailKey),
        }),
      });
    }
  );

export const removeKey = async (data: { which: 'ai' | 'email' }) =>
  runAction(
    { roles: ['admin'], schema: removeKeySchema, data },
    async ({ which }) => {
      await save(
        which === 'ai'
          ? { aiKey: null, aiKeyHint: null, aiModel: null }
          : {
              emailKey: null,
              emailKeyHint: null,
              notifyAbsences: false,
              notifyResults: false,
            }
      );
    }
  );

export const resendNotification = async (data: { id: number }) =>
  runAction(
    { roles: ['admin'], schema: numericIdSchema, data },
    async ({ id }) => sendAgain(id)
  );
