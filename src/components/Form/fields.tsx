import { LoaderCircle } from 'lucide-react';

export const Label = ({
  children,
  required,
  htmlFor,
}: {
  children: React.ReactNode;
  required?: boolean;
  htmlFor?: string;
}) => (
  <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium">
    {children}
    {required && (
      <span className="ml-0.5 text-brick" aria-hidden>
        *
      </span>
    )}
  </label>
);

export const inputCls = (hasError?: boolean) =>
  hasError ? 'field field-error' : 'field';

export const ErrorMsg = ({ msg }: { msg?: string }) =>
  msg ? (
    <p role="alert" className="mt-1 text-xs text-brick-deep">
      {msg}
    </p>
  ) : null;

export const SectionHeader = ({ label }: { label: string }) => (
  <h3 className="mb-4 mt-8 font-semibold first-of-type:mt-0">{label}</h3>
);

export const SubmitButton = ({
  pending,
  type,
  noun,
}: {
  pending: boolean;
  type: 'create' | 'update';
  noun: string;
}) => (
  // Stays in view while a long form scrolls behind it.
  <div className="sticky bottom-0 z-10 -mx-5 mt-auto border-t border-line bg-white px-5 py-4 sm:-mx-6 sm:px-6">
    <button
      type="submit"
      disabled={pending}
      className="btn btn-primary h-11 w-full"
    >
      {pending && (
        <LoaderCircle size={17} className="animate-spin" aria-hidden />
      )}
      {type === 'create' ? `Add ${noun}` : 'Save changes'}
    </button>
  </div>
);
