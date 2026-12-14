/** Replaces every occurrence of a secret in a string. Applied to all error output. */
export const redact = (text: string, secrets: readonly string[]): string =>
  secrets.filter((s) => s.length > 0).reduce((acc, s) => acc.split(s).join('<redacted>'), text);
