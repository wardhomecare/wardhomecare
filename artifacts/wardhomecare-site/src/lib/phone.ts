/** Returns an error message when a contact phone number cannot be called. */
export function phoneProblem(value: string) {
  const trimmed = value.trim();
  if (!trimmed || /[a-z]/i.test(trimmed)) return 'Enter a phone number with at least 10 digits.';
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return 'Enter a phone number with at least 10 digits.';
  if (/^(\d)\1+$/.test(digits)) return 'Enter a phone number that can be called.';

  const national = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits.length === 10 ? digits : '';
  if (national && (national[0] < '2' || national[3] < '2')) return 'Enter a phone number that can be called.';
  return '';
}
