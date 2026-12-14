import { BANK_CODES } from "./constants.js";

export function generateIBAN(bank) {
  const bankCode = BANK_CODES[bank] || "BANK";
  const accountNumber = String(Math.floor(1000000000 + Math.random() * 8999999999));
  const bban = bankCode + accountNumber;
  const rearranged = bban + "NL00";
  const converted = rearranged.replace(/[A-Z]/g, (ch) => (ch.charCodeAt(0) - 55).toString());
  let remainder = converted;
  while (remainder.length > 2) {
    const chunk = remainder.slice(0, 9);
    remainder = String(parseInt(chunk, 10) % 97) + remainder.slice(chunk.length);
  }
  const checkDigits = String(98 - (parseInt(remainder, 10) % 97)).padStart(2, "0");
  return `NL${checkDigits}${bankCode}${accountNumber}`;
}
