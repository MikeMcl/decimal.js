// Type checks for decimal.d.mts: npx -p typescript tsc --noEmit --strict --module nodenext test/types.mts

import Default, { Decimal, DecimalLite, add } from '../decimal.mjs';

const lite = new DecimalLite(1);
const a: Decimal = new Decimal(1).plus(2);
const b: Decimal = Decimal(3);
const c: DecimalLite = add(lite, a);
const D: typeof Decimal = Default.clone({ precision: 5 });
const v: Decimal.Value = '1';
const r: Decimal.Rounding = Decimal.ROUND_UP;

// isDecimal does not narrow a DecimalLite to a Decimal, also on a clone.
const x: unknown = lite;
if (Decimal.isDecimal(x)) {
  const y: DecimalLite = x;
  // @ts-expect-error A DecimalLite has no prototype methods.
  x.plus(2);
}
if (D.isDecimal(x)) {
  // @ts-expect-error A DecimalLite has no prototype methods.
  x.plus(2);
}

export { b, c, v, r };
