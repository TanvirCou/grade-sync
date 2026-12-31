'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'react-toastify';
import type { ActionState } from './run-action';

/** Runs a server action, shows how it went and refreshes the page. */
export const useServerAction = () => {
  const [pending, start] = useTransition();
  const router = useRouter();

  const run = <Data>(
    action: () => Promise<ActionState<Data>>,
    {
      done,
      onSuccess,
      onError,
    }: {
      done?: string;
      onSuccess?: (data: Data | undefined) => void;
      /** Shows the message in the page instead of a toast. */
      onError?: (message: string) => void;
    } = {}
  ) =>
    start(async () => {
      let state: ActionState<Data>;
      try {
        state = await action();
      } catch {
        state = { success: false, error: true };
      }
      if (state.success) {
        if (done) toast.success(done);
        onSuccess?.(state.data);
        router.refresh();
      } else {
        const message =
          state.message ?? 'Something went wrong. Please try again.';
        if (onError) onError(message);
        else toast.error(message);
      }
    });

  return { pending, run };
};
