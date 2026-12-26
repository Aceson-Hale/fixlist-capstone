// Checks a required text field. Returns the problem in plain words, or null if it's fine.
export function checkText(value, label, maxLength) {
  if (value === undefined || value === null) return `${label} is required`;
  if (typeof value !== 'string') return `${label} must be text`;
  const length = value.trim().length;
  if (length === 0) return `${label} can't be blank`;
  if (length > maxLength) return `${label} must be ${maxLength} characters or fewer`;
  return null;
}
