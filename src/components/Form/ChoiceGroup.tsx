import type { UseFormRegisterReturn } from 'react-hook-form';
import { Check } from 'lucide-react';

/** Several choices from a short list, each one a click to add or remove. */
const ChoiceGroup = ({
  legend,
  options,
  field,
  empty,
}: {
  legend: string;
  options: { value: string; label: string }[];
  field: UseFormRegisterReturn;
  empty: string;
}) => (
  <fieldset>
    <legend className="mb-2 text-[13px] font-medium">{legend}</legend>
    {options.length === 0 && <p className="text-muted">{empty}</p>}
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <label
          key={option.value}
          className="relative flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] ring-1 ring-inset ring-line transition-colors hover:bg-page has-[:checked]:bg-brand-tint has-[:checked]:font-medium has-[:checked]:text-brand-deep has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand has-[:checked]:ring-brand"
        >
          <input
            type="checkbox"
            value={option.value}
            className="peer sr-only"
            {...field}
          />
          <Check size={14} aria-hidden className="hidden peer-checked:block" />
          {option.label}
        </label>
      ))}
    </div>
  </fieldset>
);

export default ChoiceGroup;
