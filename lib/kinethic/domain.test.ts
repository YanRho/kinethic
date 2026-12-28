import { describe, expect, it } from "vitest";
import { kgToLb, lbToKg, parseProfileDetails, roundTo1 } from "./domain";

describe("weight unit conversion", () => {
  it("round-trips lb to kg and back", () => {
    expect(roundTo1(kgToLb(lbToKg(150)))).toBe(150);
  });

  it("parses a kg weight and stores it converted to lb", () => {
    const details = parseProfileDetails("", "", "70", "kg", "");
    if (typeof details === "string") throw new Error(details);
    expect(details.weightLb).toBeCloseTo(154.3, 1);
  });

  it("parses an lb weight and stores it unchanged", () => {
    const details = parseProfileDetails("", "", "150", "lb", "");
    if (typeof details === "string") throw new Error(details);
    expect(details.weightLb).toBe(150);
  });

  it("rejects a kg weight outside the valid range", () => {
    expect(typeof parseProfileDetails("", "", "900", "kg", "")).toBe(
      "string",
    );
  });

  it("accepts a kg weight within the valid range", () => {
    expect(typeof parseProfileDetails("", "", "100", "kg", "")).not.toBe(
      "string",
    );
  });
});

describe("height validation", () => {
  it("accepts a height within range", () => {
    const details = parseProfileDetails("", "", "", "lb", "70");
    if (typeof details === "string") throw new Error(details);
    expect(details.heightIn).toBe(70);
  });

  it("rejects a height outside the valid range", () => {
    expect(typeof parseProfileDetails("", "", "", "lb", "9")).toBe("string");
  });

  it("leaves height undefined when blank", () => {
    const details = parseProfileDetails("", "", "", "lb", "");
    if (typeof details === "string") throw new Error(details);
    expect(details.heightIn).toBeUndefined();
  });
});

describe("birthdate validation", () => {
  it("accepts a valid calendar date", () => {
    const details = parseProfileDetails("1990-06-15", "", "", "lb", "");
    if (typeof details === "string") throw new Error(details);
    expect(details.birthDate).toBe("1990-06-15");
  });

  it("rejects an impossible calendar date like February 30", () => {
    expect(typeof parseProfileDetails("2000-02-30", "", "", "lb", "")).toBe(
      "string",
    );
  });

  it("rejects an age outside the 13-120 range", () => {
    expect(
      typeof parseProfileDetails("2020-01-01", "", "", "lb", ""),
    ).toBe("string");
  });

  it("leaves birthdate undefined when blank", () => {
    const details = parseProfileDetails("", "", "", "lb", "");
    if (typeof details === "string") throw new Error(details);
    expect(details.birthDate).toBeUndefined();
  });
});
