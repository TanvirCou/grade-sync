'use client';

import { resendNotification } from '@/lib/actions/settings.actions';
import { useServerAction } from '@/lib/use-server-action';
import { RotateCw } from 'lucide-react';

const SendAgain = ({ id }: { id: number }) => {
  const { pending, run } = useServerAction();
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label="Send again"
      title="Send again"
      disabled={pending}
      onClick={() =>
        run(() => resendNotification({ id }), {
          done: 'Put back in the queue.',
        })
      }
    >
      <RotateCw size={17} className={pending ? 'animate-spin' : ''} />
    </button>
  );
};

export default SendAgain;
