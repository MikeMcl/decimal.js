// Type definitions for decimal.js >=7.0.0
// Project: https://github.com/MikeMcl/decimal.js
// Definitions by: Michael Mclaughlin <https://github.com/MikeMcl>
// Definitions: https://github.com/MikeMcl/decimal.js
//
// Documentation: http://mikemcl.github.io/decimal.js/
//
// Exports:
//
//   class     Decimal (default export)
//   type      Decimal.Constructor
//   type      Decimal.Instance
//   type      Decimal.Modulo
//   type      Decimal.Rounding
//   type      Decimal.Value
//   interface Decimal.Config
//   interface Decimal.Format
//
// Example (alternative syntax commented-out):
//
//   import {Decimal} from "decimal.js"
//   //import Decimal from "decimal.js"
//
//   let r: Decimal.Rounding = Decimal.ROUND_UP;
//   let c: Decimal.Config = {precision: 4, rounding: r};
//   Decimal.set(c);
//   let v: Decimal.Value = '12345.6789';
//   let d: Decimal = new Decimal(v);
//   //let d: Decimal.Instance = new Decimal(v);
//
// The use of compiler option `--strictNullChecks` is recommended.

export default Decimal;

export namespace Decimal {
  export type Constructor = typeof Decimal;
  export type Instance = Decimal;
  export type Rounding = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  export type Modulo = Rounding | 9;
  export type Value = string | number | bigint | Decimal;

  // http://mikemcl.github.io/decimal.js/#constructor-properties
  export interface Config {
    precision?: number;
    rounding?: Rounding;
    toExpNeg?: number;
    toExpPos?: number;
    minE?: number;
    maxE?: number;
    crypto?: boolean;
    modulo?: Modulo;
    format?: Format;
    defaults?: boolean;
  }

  // http://mikemcl.github.io/decimal.js/#format
  export interface Format {
    prefix?: string;
    negativeSign?: string;
    positiveSign?: string;
    groupSeparator?: string;
    groupSize?: number;
    secondaryGroupSize?: number;
    decimalSeparator?: string;
    fractionGroupSeparator?: string;
    fractionGroupSize?: number;
    suffix?: string;
  }
}

export declare class Decimal {
  readonly d: number[];
  readonly e: number;
  readonly s: number;

  constructor(x: Decimal.Value);

  absoluteValue(): Decimal;
  abs(): Decimal;

  ceil(): Decimal;

  clampedTo(min: Decimal.Value, max: Decimal.Value): Decimal;
  clamp(min: Decimal.Value, max: Decimal.Value): Decimal;

  comparedTo(x: Decimal.Value, tolerance?: Decimal.Value): number;
  cmp(x: Decimal.Value, tolerance?: Decimal.Value): number;

  cosine(): Decimal;
  cos(): Decimal;

  cubeRoot(): Decimal;
  cbrt(): Decimal;

  decimalPlaces(): number;
  dp(): number;

  dividedBy(x: Decimal.Value): Decimal;
  div(x: Decimal.Value): Decimal;

  dividedToIntegerBy(x: Decimal.Value): Decimal;
  idiv(x: Decimal.Value): Decimal;
  /** @deprecated Use `idiv` instead. */
  divToInt(x: Decimal.Value): Decimal;

  equals(x: Decimal.Value, tolerance?: Decimal.Value): boolean;
  eq(x: Decimal.Value, tolerance?: Decimal.Value): boolean;

  floor(): Decimal;

  greaterThan(x: Decimal.Value, tolerance?: Decimal.Value): boolean;
  gt(x: Decimal.Value, tolerance?: Decimal.Value): boolean;

  greaterThanOrEqualTo(x: Decimal.Value, tolerance?: Decimal.Value): boolean;
  gte(x: Decimal.Value, tolerance?: Decimal.Value): boolean;

  hyperbolicCosine(): Decimal;
  cosh(): Decimal;

  hyperbolicSine(): Decimal;
  sinh(): Decimal;

  hyperbolicTangent(): Decimal;
  tanh(): Decimal;

  inverseCosine(): Decimal;
  acos(): Decimal;

  inverseHyperbolicCosine(): Decimal;
  acosh(): Decimal;

  inverseHyperbolicSine(): Decimal;
  asinh(): Decimal;

  inverseHyperbolicTangent(): Decimal;
  atanh(): Decimal;

  inverseSine(): Decimal;
  asin(): Decimal;

  inverseTangent(): Decimal;
  atan(): Decimal;

  isFinite(): boolean;

  isInteger(): boolean;
  isInt(): boolean;

  isNaN(): boolean;

  isNegative(): boolean;
  isNeg(): boolean;

  isPositive(): boolean;
  isPos(): boolean;

  isZero(): boolean;

  lessThan(x: Decimal.Value, tolerance?: Decimal.Value): boolean;
  lt(x: Decimal.Value, tolerance?: Decimal.Value): boolean;

  lessThanOrEqualTo(x: Decimal.Value, tolerance?: Decimal.Value): boolean;
  lte(x: Decimal.Value, tolerance?: Decimal.Value): boolean;

  logarithm(x?: Decimal.Value): Decimal;
  log(x?: Decimal.Value): Decimal;

  minus(x: Decimal.Value): Decimal;
  sub(x: Decimal.Value): Decimal;

  modulo(x: Decimal.Value): Decimal;
  mod(x: Decimal.Value): Decimal;

  naturalExponential(): Decimal;
  exp(): Decimal;

  naturalLogarithm(): Decimal;
  ln(): Decimal;

  negated(): Decimal;
  neg(): Decimal;

  plus(x: Decimal.Value): Decimal;
  add(x: Decimal.Value): Decimal;

  precision(includeZeros?: boolean): number;
  sd(includeZeros?: boolean): number;

  rootn(n: number): Decimal;

  round(): Decimal;

  sine() : Decimal;
  sin() : Decimal;

  squareRoot(): Decimal;
  sqrt(): Decimal;

  tangent() : Decimal;
  tan() : Decimal;

  times(x: Decimal.Value): Decimal;
  mul(x: Decimal.Value) : Decimal;

  toBigInt(): bigint | null;

  toBinary(significantDigits?: number): string;
  toBinary(significantDigits: number, rounding: Decimal.Rounding): string;

  toDecimalPlaces(decimalPlaces?: number): Decimal;
  toDecimalPlaces(decimalPlaces: number, rounding: Decimal.Rounding): Decimal;
  toDP(decimalPlaces?: number): Decimal;
  toDP(decimalPlaces: number, rounding: Decimal.Rounding): Decimal;

  toExponential(decimalPlaces?: number): string;
  toExponential(decimalPlaces: number, rounding: Decimal.Rounding): string;

  toFixed(decimalPlaces?: number): string;
  toFixed(decimalPlaces: number, rounding: Decimal.Rounding): string;

  toFormat(options?: Decimal.Format): string;
  toFormat(
    decimalPlaces: number | readonly [min?: number | null, max?: number | null] | null | undefined,
    options?: Decimal.Format
  ): string;
  toFormat(
    decimalPlaces: number | readonly [min?: number | null, max?: number | null] | null | undefined,
    rounding: Decimal.Rounding | null | undefined,
    options?: Decimal.Format
  ): string;

  toFraction(maxDenominator?: Decimal.Value): [numerator: Decimal, denominator: Decimal];

  toHexadecimal(significantDigits?: number): string;
  toHexadecimal(significantDigits: number, rounding: Decimal.Rounding): string;
  toHex(significantDigits?: number): string;
  toHex(significantDigits: number, rounding?: Decimal.Rounding): string;

  toJSON(): string;

  toNearest(x: Decimal.Value, rounding?: Decimal.Rounding): Decimal;

  toNumber(): number;

  toOctal(significantDigits?: number): string;
  toOctal(significantDigits: number, rounding: Decimal.Rounding): string;

  toPower(x: Decimal.Value): Decimal;
  pow(x: Decimal.Value): Decimal;

  toPrecision(significantDigits?: number): string;
  toPrecision(significantDigits: number, rounding: Decimal.Rounding): string;

  toSignificantDigits(significantDigits?: number): Decimal;
  toSignificantDigits(significantDigits: number, rounding: Decimal.Rounding): Decimal;
  toSD(significantDigits?: number): Decimal;
  toSD(significantDigits: number, rounding: Decimal.Rounding): Decimal;

  toString(): string;

  truncated(): Decimal;
  trunc(): Decimal;

  valueOf(): string;

  static abs(x: Decimal.Value): Decimal;
  static acos(x: Decimal.Value): Decimal;
  static acosh(x: Decimal.Value): Decimal;
  static add(x: Decimal.Value, y: Decimal.Value): Decimal;
  static asin(x: Decimal.Value): Decimal;
  static asinh(x: Decimal.Value): Decimal;
  static atan(x: Decimal.Value): Decimal;
  static atanh(x: Decimal.Value): Decimal;
  static atan2(y: Decimal.Value, x: Decimal.Value): Decimal;
  static cbrt(x: Decimal.Value): Decimal;
  static ceil(x: Decimal.Value): Decimal;
  static clamp(x: Decimal.Value, min: Decimal.Value, max: Decimal.Value): Decimal;
  static clone(object?: Decimal.Config): Decimal.Constructor;
  static config(object: Decimal.Config): Decimal.Constructor;
  static cos(x: Decimal.Value): Decimal;
  static cosh(x: Decimal.Value): Decimal;
  static div(x: Decimal.Value, y: Decimal.Value): Decimal;
  static exp(x: Decimal.Value): Decimal;
  static floor(x: Decimal.Value): Decimal;
  static hypot(arr: Decimal.Value[]): Decimal;
  static hypot(...x: Decimal.Value[]): Decimal;
  static isDecimal(object: any): object is Decimal;
  static ln(x: Decimal.Value): Decimal;
  static log(x: Decimal.Value, base?: Decimal.Value): Decimal;
  static log2(x: Decimal.Value): Decimal;
  static log10(x: Decimal.Value): Decimal;
  static max(arr: Decimal.Value[]): Decimal;
  static max(...x: Decimal.Value[]): Decimal;
  static min(arr: Decimal.Value[]): Decimal;
  static min(...x: Decimal.Value[]): Decimal;
  static mod(x: Decimal.Value, y: Decimal.Value): Decimal;
  static mul(x: Decimal.Value, y: Decimal.Value): Decimal;
  static noConflict(): Decimal.Constructor;   // Browser only
  static pow(base: Decimal.Value, exponent: Decimal.Value): Decimal;
  static random(significantDigits?: number): Decimal;
  static rootn(x: Decimal.Value, n: number): Decimal;
  static round(x: Decimal.Value): Decimal;
  static set(object: Decimal.Config): Decimal.Constructor;
  static sign(x: Decimal.Value): number;
  static sin(x: Decimal.Value): Decimal;
  static sinh(x: Decimal.Value): Decimal;
  static sqrt(x: Decimal.Value): Decimal;
  static sub(x: Decimal.Value, y: Decimal.Value): Decimal;
  static sum(arr: Decimal.Value[]): Decimal;
  static sum(...x: Decimal.Value[]): Decimal;
  static tan(x: Decimal.Value): Decimal;
  static tanh(x: Decimal.Value): Decimal;
  static trunc(x: Decimal.Value): Decimal;

  static readonly default?: Decimal.Constructor;
  static readonly Decimal?: Decimal.Constructor;

  static readonly precision: number;
  static readonly rounding: Decimal.Rounding;
  static readonly toExpNeg: number;
  static readonly toExpPos: number;
  static readonly minE: number;
  static readonly maxE: number;
  static readonly crypto: boolean;
  static readonly modulo: Decimal.Modulo;
  static readonly format: Decimal.Format;

  static readonly ROUND_UP: 0;
  static readonly ROUND_DOWN: 1;
  static readonly ROUND_CEIL: 2;
  static readonly ROUND_FLOOR: 3;
  static readonly ROUND_HALF_UP: 4;
  static readonly ROUND_HALF_DOWN: 5;
  static readonly ROUND_HALF_EVEN: 6;
  static readonly ROUND_HALF_CEIL: 7;
  static readonly ROUND_HALF_FLOOR: 8;
  static readonly EUCLID: 9;
}

export declare function Decimal(x: Decimal.Value): Decimal;
