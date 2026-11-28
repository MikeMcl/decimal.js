// Type checks for decimal.d.mts: npx -p typescript tsc --noEmit --strict --module nodenext test/types.mts

import { Decimal, DecimalLite, add } from '../decimal.mjs';

const lite = new DecimalLite(1);

// A Decimal converts and does arithmetic with a DecimalLite.
const a: Decimal = new Decimal(lite);
const b: Decimal = new Decimal(1).plus(lite).times(new DecimalLite(2));
const c: Decimal = Decimal.max(lite, a, 3);
const d: DecimalLite = add(lite, b);

// isDecimal does not narrow a DecimalLite to a Decimal.
const x: unknown = lite;
if (Decimal.isDecimal(x)) {
  const y: DecimalLite = x;
  // @ts-expect-error A DecimalLite has no prototype methods.
  x.plus(2);
}

export { c, d };
