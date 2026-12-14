import { describe, expect, it } from "vitest";
import { generateIBAN } from "../../src/lib/iban.js";
import { IDEAL_BANKS } from "../../src/lib/constants.js";
import { decodeJwt } from "../../src/lib/api.js";

function mod97(iban) {
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  const digits = rearranged.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  return BigInt(digits) % 97n;
}

describe("generateIBAN", () => {
  it.each(IDEAL_BANKS)("geeft een geldig NL-IBAN (mod-97) voor %s", (bank) => {
    for (let i = 0; i < 20; i++) {
      const iban = generateIBAN(bank);
      expect(iban).toMatch(/^NL\d{2}[A-Z]{4}\d{10}$/);
      expect(mod97(iban)).toBe(1n);
    }
  });
});

describe("decodeJwt", () => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  it("leest de gegevens uit een token", () => {
    const token = `${b64({ alg: "none" })}.${b64({ email: "a@b.nl", given_name: "Zoë" })}.sig`;
    expect(decodeJwt(token)).toMatchObject({ email: "a@b.nl", given_name: "Zoë" });
  });
  it("geeft null bij een ongeldig token", () => {
    expect(decodeJwt("kapot")).toBeNull();
    expect(decodeJwt("")).toBeNull();
  });
});
