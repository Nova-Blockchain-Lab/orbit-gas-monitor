export function weiToEth(wei: bigint | string): string {
  const w = BigInt(wei);
  const whole = w / 10n ** 18n;
  const frac = w % 10n ** 18n;
  const fracStr = frac.toString().padStart(18, "0").slice(0, 6);
  return `${whole}.${fracStr}`;
}

export function weiToGwei(wei: bigint | string): string {
  const w = BigInt(wei);
  const whole = w / 10n ** 9n;
  const frac = w % 10n ** 9n;
  const fracStr = frac.toString().padStart(9, "0").slice(0, 3);
  return `${whole}.${fracStr}`;
}

export function padRight(s: string, len: number): string {
  return s.length >= len ? s : s + " ".repeat(len - s.length);
}

export function padLeft(s: string, len: number): string {
  return s.length >= len ? s : " ".repeat(len - s.length) + s;
}
