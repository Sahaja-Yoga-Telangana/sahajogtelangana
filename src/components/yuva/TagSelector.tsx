'use client';

import toast from 'react-hot-toast';
import { FiCheck } from 'react-icons/fi';

export default function TagSelector({
  label,
  options,
  value,
  max,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: string[];
  max: number;
  onChange: (next: string[]) => void;
}) {
  const toggle = (option: string) => {
    if (value.includes(option)) {
      onChange(value.filter((item) => item !== option));
      return;
    }
    if (value.length >= max) {
      toast.error(`You can choose up to ${max}`);
      return;
    }
    onChange([...value, option]);
  };

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <label className="text-sm font-semibold text-[color:var(--ink)]">{label}</label>
        <span className="text-xs text-[color:var(--muted)]">
          ({value.length}/{max})
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = value.includes(option);
          return (
            <button
              key={option}
              type="button"
              onClick={() => toggle(option)}
              aria-pressed={selected}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                selected
                  ? 'border-[color:var(--accent)] bg-[color:var(--accent-200)] font-semibold text-[color:var(--primary-600)]'
                  : 'border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--ink)] hover:bg-[color:var(--surface-2)]'
              }`}
            >
              {selected ? <FiCheck className="h-3.5 w-3.5" aria-hidden="true" /> : null}
              <span>{option}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
