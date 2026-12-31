'use client';

import {
  checkAiKey,
  removeKey,
  saveAiSettings,
  testAi,
} from '@/lib/actions/settings.actions';
import { useServerAction } from '@/lib/use-server-action';
import { AiProvider } from '@prisma/client';
import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { Label } from '../Form/fields';

const SERVICES: Record<
  AiProvider,
  { label: string; keysAt: string; suggested: RegExp }
> = {
  GEMINI: {
    label: 'Google Gemini',
    keysAt: 'aistudio.google.com/apikey',
    suggested: /^gemini-[\d.]+-flash$/,
  },
  OPENAI: {
    label: 'OpenAI',
    keysAt: 'platform.openai.com/api-keys',
    suggested: /^gpt-[\d.]+-mini$/,
  },
  CLAUDE: {
    label: 'Anthropic Claude',
    keysAt: 'platform.claude.com/keys/api-keys',
    suggested: /^claude-opus-5-6$/,
  },
};

export type AiSettingsView = {
  provider: AiProvider | null;
  model: string | null;
  keyHint: string | null;
  inputPrice: number | null;
  outputPrice: number | null;
  dailyLimit: number;
};

const AiSettingsForm = ({ saved }: { saved: AiSettingsView }) => {
  const [provider, setProvider] = useState<AiProvider>(
    saved.provider ?? 'GEMINI'
  );
  const [key, setKey] = useState('');
  const [model, setModel] = useState(saved.model ?? '');
  const [models, setModels] = useState<string[]>([]);
  const check = useServerAction();
  const save = useServerAction();
  const test = useServerAction();

  const hasSavedKey = Boolean(saved.keyHint) && saved.provider === provider;
  const service = SERVICES[provider];
  const choices =
    model && !models.includes(model) ? [model, ...models] : models;

  const chooseProvider = (next: AiProvider) => {
    setProvider(next);
    setKey('');
    setModels([]);
    setModel(next === saved.provider ? (saved.model ?? '') : '');
  };

  const onCheck = () =>
    check.run(() => checkAiKey({ aiProvider: provider, aiKey: key || null }), {
      done: 'The key works. Choose a model and save.',
      onSuccess: (list = []) => {
        setModels(list);
        if (!list.includes(model)) {
          const suggested = list.filter((id) => service.suggested.test(id));
          setModel(suggested[suggested.length - 1] ?? '');
        }
      },
    });

  const onSave = (form: FormData) =>
    save.run(
      () =>
        saveAiSettings({
          aiProvider: provider,
          aiKey: key || null,
          aiModel: model,
          aiInputPrice: form.get('aiInputPrice') as never,
          aiOutputPrice: form.get('aiOutputPrice') as never,
          aiDailyLimit: form.get('aiDailyLimit') as never,
        }),
      { done: 'AI settings saved.', onSuccess: () => setKey('') }
    );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave(new FormData(event.currentTarget));
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="aiProvider">AI service</Label>
          <select
            id="aiProvider"
            className="field"
            value={provider}
            onChange={(event) =>
              chooseProvider(event.target.value as AiProvider)
            }
          >
            {Object.entries(SERVICES).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label htmlFor="aiKey">API key</Label>
          <div className="flex gap-2">
            <input
              id="aiKey"
              type="password"
              autoComplete="off"
              data-1p-ignore
              className="field"
              value={key}
              onChange={(event) => setKey(event.target.value)}
              placeholder={
                hasSavedKey
                  ? `Saved, ends in ${saved.keyHint}`
                  : 'Paste the key'
              }
              aria-describedby="aiKeyHelp"
            />
            <button
              type="button"
              className="btn btn-quiet h-auto"
              onClick={onCheck}
              disabled={check.pending || (!key && !hasSavedKey)}
            >
              {check.pending && (
                <LoaderCircle size={16} className="animate-spin" aria-hidden />
              )}
              Check
            </button>
          </div>
          <p id="aiKeyHelp" className="mt-1.5 text-xs text-muted">
            Get one at {service.keysAt}. It is stored encrypted and never shown
            again.
          </p>
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="aiModel">Model</Label>
          <select
            id="aiModel"
            className="field"
            value={model}
            onChange={(event) => setModel(event.target.value)}
            disabled={choices.length === 0}
          >
            <option value="">
              {choices.length === 0
                ? 'Check the key to see its models'
                : 'Choose a model'}
            </option>
            {choices.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
        <div>
          <Label htmlFor="aiDailyLimit">Requests a day</Label>
          <input
            id="aiDailyLimit"
            name="aiDailyLimit"
            type="number"
            min={1}
            className="field"
            defaultValue={saved.dailyLimit}
          />
        </div>
        <div>
          <Label htmlFor="aiInputPrice">Input price, $ per 1M tokens</Label>
          <input
            id="aiInputPrice"
            name="aiInputPrice"
            type="number"
            min={0}
            step="any"
            className="field"
            placeholder="Optional"
            defaultValue={saved.inputPrice ?? ''}
          />
        </div>
        <div>
          <Label htmlFor="aiOutputPrice">Output price, $ per 1M tokens</Label>
          <input
            id="aiOutputPrice"
            name="aiOutputPrice"
            type="number"
            min={0}
            step="any"
            className="field"
            placeholder="Optional"
            defaultValue={saved.outputPrice ?? ''}
          />
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">
        Add both prices from the service&apos;s price page to see the cost of
        each feature below.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={save.pending || !model}
        >
          Save AI settings
        </button>
        {saved.keyHint && (
          <>
            <button
              type="button"
              className="btn btn-quiet"
              disabled={test.pending}
              onClick={() =>
                test.run(testAi, { done: 'The model answered correctly.' })
              }
            >
              {test.pending && (
                <LoaderCircle size={16} className="animate-spin" aria-hidden />
              )}
              Send a test question
            </button>
            <button
              type="button"
              className="btn text-brick-deep hover:bg-brick-tint"
              disabled={save.pending}
              onClick={() =>
                save.run(() => removeKey({ which: 'ai' }), {
                  done: 'AI key removed.',
                  onSuccess: () => {
                    setModel('');
                    setModels([]);
                  },
                })
              }
            >
              Remove key
            </button>
          </>
        )}
      </div>
    </form>
  );
};

export default AiSettingsForm;
