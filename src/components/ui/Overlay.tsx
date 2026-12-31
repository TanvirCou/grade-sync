'use client';

import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

// Escape should first close a dropdown that is open inside the panel.
const hasOpenSelect = () =>
  CSS.supports('selector(:open)') &&
  document.querySelector('select:open') !== null;

// "sheet" slides in from the side for forms; "dialog" is a small question.
const Overlay = ({
  title,
  variant,
  onClose,
  children,
}: {
  title: string;
  variant: 'sheet' | 'dialog';
  onClose: () => void;
  children: React.ReactNode;
}) => {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !hasOpenSelect()) close.current();
      if (event.key !== 'Tab' || !panel.current) return;

      // Keep the keyboard inside the open panel.
      const focusable = panel.current.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not([type="hidden"]), select, textarea'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === panel.current)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, []);

  const isSheet = variant === 'sheet';

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex ${isSheet ? 'justify-end' : 'items-center justify-center p-4'}`}
    >
      <div
        className="absolute inset-0 animate-fade-in bg-brand-deep/40 backdrop-blur-sm"
        // A half-filled form should not vanish on a stray click.
        onClick={isSheet ? undefined : onClose}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative flex w-full flex-col bg-white outline-none ${
          isSheet
            ? 'h-full max-w-xl animate-sheet-in sm:rounded-l-3xl'
            : 'max-w-md animate-dialog-in rounded-2xl'
        }`}
      >
        <div
          className={`flex items-center justify-between gap-4 px-5 sm:px-6 ${isSheet ? 'border-b border-line py-4' : 'pb-2 pt-5'}`}
        >
          <h2 id={titleId} className="text-lg font-semibold tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="icon-btn -mr-2"
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>
        <div
          className={`min-h-0 flex-1 overflow-y-auto px-5 sm:px-6 ${isSheet ? 'pt-5' : 'pb-6'}`}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default Overlay;
