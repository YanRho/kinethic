"use client";

import { WeightUnit, kgToLb, lbToKg, roundTo1 } from "@/lib/kinethic/domain";
import { AppInput } from "@/components/kinethic-ui";

const weightRanges: Record<WeightUnit, [number, number]> = {
  lb: [33, 1400],
  kg: [15, 635],
};

export function WeightInput({
  value,
  unit,
  onChange,
}: {
  value: string;
  unit: WeightUnit;
  onChange(next: { value: string; unit: WeightUnit }): void;
}) {
  const [min, max] = weightRanges[unit];

  const changeUnit = (nextUnit: WeightUnit) => {
    if (nextUnit === unit) return;
    const current = Number(value);
    if (!value.trim() || Number.isNaN(current)) {
      onChange({ value, unit: nextUnit });
      return;
    }
    const converted = nextUnit === "kg" ? lbToKg(current) : kgToLb(current);
    onChange({ value: String(roundTo1(converted)), unit: nextUnit });
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-300">Weight</span>
        <div
          role="group"
          aria-label="Weight unit"
          className="inline-flex overflow-hidden rounded-full border border-white/10"
        >
          {(["lb", "kg"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={unit === option}
              onClick={() => changeUnit(option)}
              className={`px-3 py-1.5 text-xs font-semibold uppercase ${unit === option ? "bg-white/15 text-white" : "text-slate-500"}`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      <label className="field mt-2">
        <span className="sr-only">Weight ({unit})</span>
        <AppInput
          type="number"
          min={min}
          max={max}
          step="0.1"
          inputMode="decimal"
          value={value}
          onChange={(event) =>
            onChange({ value: event.target.value, unit })
          }
          placeholder="Weight"
        />
      </label>
    </div>
  );
}
