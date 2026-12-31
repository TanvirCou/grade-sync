import Anthropic from '@anthropic-ai/sdk';
import { AiProvider } from '@prisma/client';
import { ActionError } from '../errors';

export type AiTool = {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
};

export type AiRequest = { system: string; prompt: string; tools?: AiTool[] };

export type AiReply = {
  text: string;
  /** Unchecked: whoever runs the tool must validate the input first. */
  tool?: { name: string; input: unknown };
  inputTokens: number;
  outputTokens: number;
};

type Access = { provider: AiProvider; key: string };

const TIMEOUT = 40_000;
const MAX_TOKENS = 16_000;

// Gemini and OpenAI speak the same format. The addresses are fixed here, so a
// saved key can never be sent anywhere else.
const BASE_URL = {
  GEMINI: 'https://generativelanguage.googleapis.com/v1beta/openai',
  OPENAI: 'https://api.openai.com/v1',
};

const statusError = (status?: number) => {
  switch (status) {
    case 401:
    case 403:
      return new ActionError('The AI service did not accept the saved key.');
    case 400:
    case 404:
      return new ActionError(
        'The AI service refused the request. Check the key and model in Settings.'
      );
    case 429:
      return new ActionError(
        'The AI service has reached its limit. Try again later.'
      );
    default:
      return new ActionError('The AI service did not answer. Try again later.');
  }
};

const fetchJson = async (url: string, key: string, body?: unknown) => {
  let response: Response;
  try {
    response = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${key}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT),
      cache: 'no-store',
      redirect: 'error',
    });
  } catch {
    throw statusError();
  }
  // The body is left out of the log: it can repeat part of the key.
  if (!response.ok) {
    console.error(`AI service answered ${response.status}`);
    throw statusError(response.status);
  }
  return response.json();
};

const claude = (key: string) =>
  new Anthropic({ apiKey: key, timeout: TIMEOUT, maxRetries: 0 });

const claudeError = (err: unknown) => {
  if (!(err instanceof Anthropic.APIError)) return err;
  console.error(`AI service answered ${err.status ?? 'nothing'}`);
  return statusError(err.status);
};

const askClaude = async (
  key: string,
  model: string,
  { system, prompt, tools }: AiRequest
): Promise<AiReply> => {
  let reply: Anthropic.Beta.BetaMessage;
  try {
    reply = await claude(key).beta.messages.create({
      model,
      max_tokens: MAX_TOKENS,
      system,
      messages: [{ role: 'user', content: prompt }],
      tools: tools?.map(({ name, description, parameters }) => ({
        name,
        description,
        input_schema: parameters,
      })),
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
  } catch (err) {
    throw claudeError(err);
  }

  if (reply.stop_reason !== 'end_turn' && reply.stop_reason !== 'tool_use') {
    throw new ActionError('The AI service could not answer this.');
  }

  const tool = reply.content.find((block) => block.type === 'tool_use');
  return {
    text: reply.content
      .map((block) => (block.type === 'text' ? block.text : ''))
      .join('')
      .trim(),
    tool: tool && { name: tool.name, input: tool.input },
    inputTokens: reply.usage.input_tokens,
    outputTokens: reply.usage.output_tokens,
  };
};

const parseInput = (value: unknown) => {
  try {
    return JSON.parse(String(value || '{}'));
  } catch {
    return undefined;
  }
};

const askChatCompletions = async (
  provider: 'GEMINI' | 'OPENAI',
  key: string,
  model: string,
  { system, prompt, tools }: AiRequest
): Promise<AiReply> => {
  const reply = await fetchJson(`${BASE_URL[provider]}/chat/completions`, key, {
    model,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: prompt },
    ],
    ...(provider === 'OPENAI' ? { max_completion_tokens: MAX_TOKENS } : {}),
    ...(tools && {
      tools: tools.map((tool) => ({ type: 'function', function: tool })),
      tool_choice: 'auto',
    }),
  });

  const message = reply?.choices?.[0]?.message;
  const call = message?.tool_calls?.[0]?.function;
  if (!message) throw new ActionError('The AI service could not answer this.');

  return {
    text: String(message.content ?? '').trim(),
    tool: call && { name: call.name, input: parseInput(call.arguments) },
    inputTokens: reply.usage?.prompt_tokens ?? 0,
    outputTokens: reply.usage?.completion_tokens ?? 0,
  };
};

export const callProvider = (
  { provider, key }: Access,
  model: string,
  request: AiRequest
) =>
  provider === 'CLAUDE'
    ? askClaude(key, model, request)
    : askChatCompletions(provider, key, model, request);

// Services list every model they have; these cannot hold a conversation.
const NOT_CHAT =
  /embed|image|audio|tts|speech|whisper|transcri|realtime|live|dall|sora|veo|imagen|moderation|computer-use|robotics|aqa|davinci|babbage|instruct|lyria/i;

/** The models this key can use. Also the way to find out if a key works. */
export const listModels = async ({
  provider,
  key,
}: Access): Promise<string[]> => {
  if (provider === 'CLAUDE') {
    try {
      const page = await claude(key).models.list({ limit: 100 });
      return page.data.map((model) => model.id);
    } catch (err) {
      throw claudeError(err);
    }
  }

  const list = await fetchJson(`${BASE_URL[provider]}/models`, key);
  const ids: string[] = (list?.data ?? []).map((model: { id: string }) =>
    model.id.replace(/^models\//, '')
  );
  return ids.filter((id) => !NOT_CHAT.test(id)).sort();
};
