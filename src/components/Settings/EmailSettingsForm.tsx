'use client';

import { removeKey, saveEmailSettings } from '@/lib/actions/settings.actions';
import { useServerAction } from '@/lib/use-server-action';
import { useRef } from 'react';
import { Label } from '../Form/fields';

export type EmailSettingsView = {
  keyHint: string | null;
  from: string | null;
  absences: boolean;
  results: boolean;
};

const EmailSettingsForm = ({ saved }: { saved: EmailSettingsView }) => {
  const { pending, run } = useServerAction();
  const key = useRef<HTMLInputElement>(null);

  return (
    <form
      // New saved values, for example after the key is removed, reset the form.
      key={JSON.stringify(saved)}
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        run(
          () =>
            saveEmailSettings({
              emailKey: String(form.get('emailKey') ?? '') || null,
              emailFrom: String(form.get('emailFrom') ?? ''),
              notifyAbsences: form.has('notifyAbsences'),
              notifyResults: form.has('notifyResults'),
            }),
          {
            done: 'Email settings saved.',
            onSuccess: () => {
              if (key.current) key.current.value = '';
            },
          }
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="emailKey">Resend API key</Label>
          <input
            ref={key}
            id="emailKey"
            name="emailKey"
            type="password"
            autoComplete="off"
            data-1p-ignore
            className="field"
            placeholder={
              saved.keyHint
                ? `Saved, ends in ${saved.keyHint}`
                : 'Paste the key'
            }
          />
          <p className="mt-1.5 text-xs text-muted">
            Get one at resend.com/api-keys.
          </p>
        </div>
        <div>
          <Label htmlFor="emailFrom">Send from</Label>
          <input
            id="emailFrom"
            name="emailFrom"
            type="email"
            className="field"
            placeholder="school@example.com"
            defaultValue={saved.from ?? ''}
          />
          <p className="mt-1.5 text-xs text-muted">
            Its domain must be verified in Resend.
          </p>
        </div>
      </div>

      <fieldset className="mt-5 border-t border-line pt-5">
        <legend className="sr-only">When to email parents</legend>
        <div className="flex flex-col gap-3">
          {[
            {
              name: 'notifyAbsences',
              label: 'Email parents when their child is marked absent',
              on: saved.absences,
            },
            {
              name: 'notifyResults',
              label: 'Email parents when a result is added',
              on: saved.results,
            },
          ].map((item) => (
            <label key={item.name} className="flex items-center gap-3">
              <input
                type="checkbox"
                name={item.name}
                defaultChecked={item.on}
                className="h-[18px] w-[18px] accent-brand"
              />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          Save email settings
        </button>
        {saved.keyHint && (
          <button
            type="button"
            className="btn text-brick-deep hover:bg-brick-tint"
            disabled={pending}
            onClick={() =>
              run(() => removeKey({ which: 'email' }), {
                done: 'Email key removed. Parents get no emails now.',
              })
            }
          >
            Remove key
          </button>
        )}
      </div>
    </form>
  );
};

export default EmailSettingsForm;
