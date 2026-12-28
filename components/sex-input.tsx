"use client";

import { Sex } from "@/lib/kinethic/domain";

const options: { value: Sex; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
];

export function SexInput({
  value,
  onChange,
}: {
  value: Sex | "";
  onChange(value: Sex): void;
}) {
  return (
    <div role="group" aria-label="Sex" className="flex gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`min-h-12 flex-1 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
            value === option.value
              ? "theme-accent-surface"
              : "border-white/10 text-slate-300"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
