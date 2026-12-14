import { describe, expect, it } from "vitest";
import { isValidEmail, isValidPassword, isValidPhone, isValidPostcode } from "../../src/lib/validation.js";

describe("isValidEmail", () => {
  it.each(["naam@voorbeeld.nl", "a.b+c@sub.domein.com", " spatie@voorbeeld.nl "])("accepteert %s", (v) => {
    expect(isValidEmail(v)).toBe(true);
  });
  it.each(["", "naam", "naam@", "@voorbeeld.nl", "naam@voorbeeld", "na am@voorbeeld.nl", "naam@voorbeeld.n"])(
    "weigert %j",
    (v) => expect(isValidEmail(v)).toBe(false)
  );
});

describe("isValidPhone", () => {
  it.each(["06 12345678", "0612345678", "06-12345678", "+31612345678", "0031612345678", "010 1234567"])(
    "accepteert %s",
    (v) => expect(isValidPhone(v)).toBe(true)
  );
  it.each(["", "12345", "0012345678", "06123456", "+32612345678", "abcdefghij"])("weigert %j", (v) =>
    expect(isValidPhone(v)).toBe(false)
  );
});

describe("isValidPostcode", () => {
  it.each(["1234 AB", "1234AB", "3011ad"])("accepteert %s", (v) => expect(isValidPostcode(v)).toBe(true));
  it.each(["", "0123 AB", "123 AB", "1234 A", "1234 ABC", "AB 1234"])("weigert %j", (v) =>
    expect(isValidPostcode(v)).toBe(false)
  );
});

describe("isValidPassword", () => {
  it("vereist minimaal 8 tekens en een speciaal teken", () => {
    expect(isValidPassword("Welkom123!")).toBe(true);
    expect(isValidPassword("kort1!")).toBe(false);
    expect(isValidPassword("GeenSpeciaalTeken1")).toBe(false);
    expect(isValidPassword("")).toBe(false);
  });
});
