"use client";

import { useState } from "react";
import { AppInput } from "@/components/kinethic-ui";

const digitsOnly = (value: string) => value.replace(/\D/g, "").slice(0, 8);

const formatDigits = (digits: string) => {
  const month = digits.slice(0, 2);
  const day = digits.slice(2, 4);
  const year = digits.slice(4, 8);
  let formatted = month;
  if (digits.length > 2) formatted += `/${day}`;
  if (digits.length > 4) formatted += `/${year}`;
  return formatted;
};

const digitsFromIso = (value: string) => {
  const [year = "", month = "", day = ""] = value.split("-");
  if (!year || !month || !day) return "";
  return `${month}${day}${year}`;
};

export function BirthdateInput({
  value,
  onChange,
}: {
  value: string;
  onChange(value: string): void;
}) {
  const [digits, setDigits] = useState(() => digitsFromIso(value));
  const [previousValue, setPreviousValue] = useState(value);
  const [selfCleared, setSelfCleared] = useState(false);

  if (value !== previousValue) {
    setPreviousValue(value);
    if (!value && !selfCleared) {
      setDigits("");
    }
    if (selfCleared) setSelfCleared(false);
  }

  const handleChange = (raw: string) => {
    const next = digitsOnly(raw);
    setDigits(next);
    if (next.length === 8) {
      const month = next.slice(0, 2);
      const day = next.slice(2, 4);
      const year = next.slice(4, 8);
      onChange(`${year}-${month}-${day}`);
    } else {
      setSelfCleared(true);
      onChange("");
    }
  };

  return (
    <AppInput
      type="text"
      inputMode="numeric"
      autoComplete="bday"
      placeholder="MM/DD/YYYY"
      maxLength={10}
      value={formatDigits(digits)}
      onChange={(event) => handleChange(event.target.value)}
    />
  );
}
