"use client";

import { useState } from "react";
import {
  HeightUnit,
  cmToIn,
  inToCm,
  roundTo1,
} from "@/lib/kinethic/domain";
import { AppInput } from "@/components/kinethic-ui";

const seedFeetInches = (heightIn: string) => {
  const inches = Number(heightIn);
  if (!heightIn || Number.isNaN(inches)) return { feet: "", inches: "" };
  return {
    feet: String(Math.floor(inches / 12)),
    inches: String(Math.round(inches % 12)),
  };
};

const seedCm = (heightIn: string) => {
  const inches = Number(heightIn);
  if (!heightIn || Number.isNaN(inches)) return "";
  return String(roundTo1(inToCm(inches)));
};

export function HeightInput({
  heightIn,
  unit,
  onChange,
}: {
  heightIn: string;
  unit: HeightUnit;
  onChange(next: { heightIn: string; unit: HeightUnit }): void;
}) {
  const [feet, setFeet] = useState(() => seedFeetInches(heightIn).feet);
  const [inches, setInches] = useState(() => seedFeetInches(heightIn).inches);
  const [cm, setCm] = useState(() => seedCm(heightIn));
  const [previousHeightIn, setPreviousHeightIn] = useState(heightIn);
  const [selfCleared, setSelfCleared] = useState(false);

  if (heightIn !== previousHeightIn) {
    setPreviousHeightIn(heightIn);
    if (!heightIn && !selfCleared) {
      setFeet("");
      setInches("");
      setCm("");
    }
    if (selfCleared) setSelfCleared(false);
  }

  const emitFeetInches = (nextFeet: string, nextInches: string) => {
    setFeet(nextFeet);
    setInches(nextInches);
    if (nextFeet.trim() && nextInches.trim()) {
      const total = Number(nextFeet) * 12 + Number(nextInches);
      onChange({ heightIn: String(total), unit: "ftin" });
    } else {
      setSelfCleared(true);
      onChange({ heightIn: "", unit: "ftin" });
    }
  };
  const emitCm = (nextCm: string) => {
    setCm(nextCm);
    if (nextCm.trim()) {
      const value = Number(nextCm);
      onChange({
        heightIn: Number.isNaN(value) ? "" : String(roundTo1(cmToIn(value))),
        unit: "cm",
      });
    } else {
      setSelfCleared(true);
      onChange({ heightIn: "", unit: "cm" });
    }
  };
  const changeUnit = (nextUnit: HeightUnit) => {
    if (nextUnit === unit) return;
    if (nextUnit === "cm") {
      if (feet.trim() && inches.trim()) {
        const total = Number(feet) * 12 + Number(inches);
        setCm(String(roundTo1(inToCm(total))));
      }
    } else if (cm.trim()) {
      const total = cmToIn(Number(cm));
      setFeet(String(Math.floor(total / 12)));
      setInches(String(Math.round(total % 12)));
    }
    onChange({ heightIn, unit: nextUnit });
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-300">Height</span>
        <div
          role="group"
          aria-label="Height unit"
          className="inline-flex overflow-hidden rounded-full border border-white/10"
        >
          {(
            [
              ["ftin", "ft/in"],
              ["cm", "cm"],
            ] as const
          ).map(([option, label]) => (
            <button
              key={option}
              type="button"
              aria-pressed={unit === option}
              onClick={() => changeUnit(option)}
              className={`px-3 py-1.5 text-xs font-semibold uppercase ${unit === option ? "bg-white/15 text-white" : "text-slate-500"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {unit === "ftin" ? (
          <>
            <label className="field">
              <span className="sr-only">Feet</span>
              <AppInput
                type="number"
                inputMode="numeric"
                min={1}
                max={8}
                placeholder="Feet"
                value={feet}
                onChange={(event) =>
                  emitFeetInches(event.target.value, inches)
                }
              />
            </label>
            <label className="field">
              <span className="sr-only">Inches</span>
              <AppInput
                type="number"
                inputMode="numeric"
                min={0}
                max={11}
                placeholder="Inches"
                value={inches}
                onChange={(event) => emitFeetInches(feet, event.target.value)}
              />
            </label>
          </>
        ) : (
          <label className="field col-span-2">
            <span className="sr-only">Centimeters</span>
            <AppInput
              type="number"
              inputMode="decimal"
              min={30}
              max={244}
              step="0.1"
              placeholder="Centimeters"
              value={cm}
              onChange={(event) => emitCm(event.target.value)}
            />
          </label>
        )}
      </div>
    </div>
  );
}
