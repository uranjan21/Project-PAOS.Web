/** Resistance past an edge: follows the finger at first, then less and less, never further than `reach`. */
export function rubber(over: number, reach = 28): number {
  if (over === 0) return 0;
  const d = Math.abs(over);
  return Math.sign(over) * ((d * reach) / (d + reach));
}
