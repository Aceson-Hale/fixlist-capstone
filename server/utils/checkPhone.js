import { checkText } from './checkText.js';

// Checks a phone number. Returns the problem in plain words, or null if it's fine.
// It can be written any normal way, like (555) 555-0100 or +1 555.555.0100
export function checkPhone(value) {
  const textProblem = checkText(value, 'Phone', 30);
  if (textProblem) return textProblem;

  const digits = value.replace(/\D/g, '').length;
  const hasOnlyPhoneCharacters = /^[\d\s()+.-]+$/.test(value);
  if (!hasOnlyPhoneCharacters || digits < 10 || digits > 15) {
    return 'Phone must be a number with 10 to 15 digits, like 555-555-0100';
  }
  return null;
}
