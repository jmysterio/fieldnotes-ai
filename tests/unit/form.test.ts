import { describe, expect, it } from "vitest";
import { formatDay } from "@/lib/dates";
import { day, httpUrl, id, InvalidInput, number, text } from "@/lib/form";

describe("formatDay", () => {
  it("shows a friendly date that doesn't shift a day in Ohio's time zone", () => {
    expect(formatDay("2026-11-28")).toBe("Sat, Nov 28, 2026");
    expect(formatDay(null)).toBe("No date");
  });
});

const f = (fields: Record<string, string>) => {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  return form;
};

describe("form checks", () => {
  it("trims text and enforces required and max length", () => {
    expect(text(f({ t: "  Loop  " }), "t", { required: true })).toBe("Loop");
    expect(() => text(f({ t: "   " }), "t", { required: true })).toThrow(InvalidInput);
    expect(() => text(f({ t: "x".repeat(201) }), "t")).toThrow(InvalidInput);
    expect(text(f({}), "t")).toBe("");
  });

  it("accepts only real calendar days", () => {
    expect(day(f({ d: "2026-11-28" }), "d")).toBe("2026-11-28");
    expect(day(f({ d: "" }), "d")).toBeNull();
    expect(() => day(f({ d: "" }), "d", { required: true })).toThrow(InvalidInput);
    expect(() => day(f({ d: "2026-02-30" }), "d")).toThrow(InvalidInput);
    expect(() => day(f({ d: "next week" }), "d")).toThrow(InvalidInput);
  });

  it("checks number ranges", () => {
    expect(number(f({ n: "41.2" }), "n", -90, 90)).toBe(41.2);
    expect(number(f({ n: "" }), "n", -90, 90)).toBeNull();
    expect(() => number(f({ n: "91" }), "n", -90, 90)).toThrow(InvalidInput);
    expect(() => number(f({ n: "abc" }), "n", -90, 90)).toThrow(InvalidInput);
  });

  it("allows only http and https links", () => {
    expect(httpUrl(f({ u: "https://www.nps.gov/cuva/" }), "u")).toBe("https://www.nps.gov/cuva/");
    expect(() => httpUrl(f({ u: "javascript:alert(1)" }), "u")).toThrow(InvalidInput);
    expect(() => httpUrl(f({ u: "not a link" }), "u")).toThrow(InvalidInput);
  });

  it("rejects ids that aren't UUIDs", () => {
    expect(() => id(f({ i: "1; drop table trips" }), "i")).toThrow(InvalidInput);
    expect(id(f({ i: "0b6f0a52-6f49-4c2e-9b0e-6d0f6f0e8c11" }), "i")).toBe("0b6f0a52-6f49-4c2e-9b0e-6d0f6f0e8c11");
  });
});
