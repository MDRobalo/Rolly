export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidPhone(phone) {
  const cleaned = phone.replace(/[\s-]/g, "");
  return /^(\+31|0031|0)[1-9][0-9]{8}$/.test(cleaned);
}

export function isValidPostcode(postcode) {
  return /^[1-9][0-9]{3}\s?[A-Za-z]{2}$/.test(postcode.trim());
}

export function isValidPassword(password) {
  return password.length >= 8 && /[!@#$%^&*(),.?":{}|<>_\-+=~`[\]\\;'/]/.test(password);
}
