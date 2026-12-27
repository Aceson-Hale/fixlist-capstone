// A MongoDB id is always 24 letters and numbers, like 66f1a2b3c4d5e6f7a8b9c0d1
export function isId(value) {
  return typeof value === 'string' && /^[0-9a-f]{24}$/i.test(value);
}
