// Type definitions for decimal.js >=7.0.0
// Project: https://github.com/MikeMcl/decimal.js
// Definitions by: Michael Mclaughlin <https://github.com/MikeMcl>
// Definitions: https://github.com/MikeMcl/decimal.js
//
// Documentation: http://mikemcl.github.io/decimal.js/
//
// Exports (available globally or when using import):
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
  export type Config = DecimalConfig;
  export type Constructor = DecimalConstructor;
  export type Format = DecimalFormat;
  export type Instance = DecimalInstance;
  export type Modulo = DecimalModulo;
  export type Rounding = DecimalRounding;
  export type Value = DecimalValue;
}

declare global {
  const Decimal: DecimalConstructor;
  type Decimal = DecimalInstance;

  namespace Decimal {
    type Config = DecimalConfig;
    type Constructor = DecimalConstructor;
    type Format = DecimalFormat;
    type Instance = DecimalInstance;
    type Modulo = DecimalModulo;
    type Rounding = DecimalRounding;
    type Value = DecimalValue;
  }
}

type DecimalInstance = Decimal;
type DecimalConstructor = typeof Decimal;
type DecimalValue = string | number | bigint |Decimal;
type DecimalRounding = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
type DecimalModulo = DecimalRounding | 9;

// http://mikemcl.github.io/decimal.js/#constructor-properties
interface DecimalConfig {
  precision?: number;
  rounding?: DecimalRounding;
  toExpNeg?: number;
  toExpPos?: number;
  minE?: number;
  maxE?: number;
  crypto?: boolean;
  modulo?: DecimalModulo;
  format?: DecimalFormat;
  defaults?: boolean;
}

// http://mikemcl.github.io/decimal.js/#format
interface DecimalFormat {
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

export declare class Decimal {
  readonly d: number[];
  readonly e: number;
  readonly s: number;

  constructor(x: DecimalValue);

  absoluteValue(): Decimal;
  abs(): Decimal;

  ceil(): Decimal;

  clampedTo(min: Decimal.Value, max: Decimal.Value): Decimal;
  clamp(min: Decimal.Value, max: Decimal.Value): Decimal;

  comparedTo(x: DecimalValue, tolerance?: DecimalValue): number;
  cmp(x: DecimalValue, tolerance?: DecimalValue): number;

  cosine(): Decimal;
  cos(): Decimal;

  cubeRoot(): Decimal;
  cbrt(): Decimal;

  decimalPlaces(): number;
  dp(): number;

  dividedBy(x: DecimalValue): Decimal;
  div(x: DecimalValue): Decimal;

  dividedToIntegerBy(x: DecimalValue): Decimal;
  idiv(x: DecimalValue): Decimal;
  /** @deprecated Use `idiv` instead. */
  divToInt(x: DecimalValue): Decimal;

  equals(x: DecimalValue, tolerance?: DecimalValue): boolean;
  eq(x: DecimalValue, tolerance?: DecimalValue): boolean;

  floor(): Decimal;

  greaterThan(x: DecimalValue, tolerance?: DecimalValue): boolean;
  gt(x: DecimalValue, tolerance?: DecimalValue): boolean;

  greaterThanOrEqualTo(x: DecimalValue, tolerance?: DecimalValue): boolean;
  gte(x: DecimalValue, tolerance?: DecimalValue): boolean;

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

  lessThan(x: DecimalValue, tolerance?: DecimalValue): boolean;
  lt(x: DecimalValue, tolerance?: DecimalValue): boolean;

  lessThanOrEqualTo(x: DecimalValue, tolerance?: DecimalValue): boolean;
  lte(x: DecimalValue, tolerance?: DecimalValue): boolean;

  logarithm(x?: DecimalValue): Decimal;
  log(x?: DecimalValue): Decimal;

  minus(x: DecimalValue): Decimal;
  sub(x: DecimalValue): Decimal;

  modulo(x: DecimalValue): Decimal;
  mod(x: DecimalValue): Decimal;

  naturalExponential(): Decimal;
  exp(): Decimal;

  naturalLogarithm(): Decimal;
  ln(): Decimal;

  negated(): Decimal;
  neg(): Decimal;

  plus(x: DecimalValue): Decimal;
  add(x: DecimalValue): Decimal;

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

  times(x: DecimalValue): Decimal;
  mul(x: DecimalValue) : Decimal;

  toBigInt(): bigint | null;

  toBinary(significantDigits?: number): string;
  toBinary(significantDigits: number, rounding: DecimalRounding): string;

  toDecimalPlaces(decimalPlaces?: number): Decimal;
  toDecimalPlaces(decimalPlaces: number, rounding: DecimalRounding): Decimal;
  toDP(decimalPlaces?: number): Decimal;
  toDP(decimalPlaces: number, rounding: DecimalRounding): Decimal;

  toExponential(decimalPlaces?: number): string;
  toExponential(decimalPlaces: number, rounding: DecimalRounding): string;

  toFixed(decimalPlaces?: number): string;
  toFixed(decimalPlaces: number, rounding: DecimalRounding): string;

  toFormat(options?: DecimalFormat): string;
  toFormat(
    decimalPlaces: number | readonly [min?: number | null, max?: number | null] | null | undefined,
    options?: DecimalFormat
  ): string;
  toFormat(
    decimalPlaces: number | readonly [min?: number | null, max?: number | null] | null | undefined,
    rounding: DecimalRounding | null | undefined,
    options?: DecimalFormat
  ): string;

  toFraction(maxDenominator?: DecimalValue): [numerator: Decimal, denominator: Decimal];

  toHexadecimal(significantDigits?: number): string;
  toHexadecimal(significantDigits: number, rounding: DecimalRounding): string;
  toHex(significantDigits?: number): string;
  toHex(significantDigits: number, rounding?: DecimalRounding): string;

  toJSON(): string;

  toNearest(x: DecimalValue, rounding?: DecimalRounding): Decimal;

  toNumber(): number;

  toOctal(significantDigits?: number): string;
  toOctal(significantDigits: number, rounding: DecimalRounding): string;

  toPower(x: DecimalValue): Decimal;
  pow(x: DecimalValue): Decimal;

  toPrecision(significantDigits?: number): string;
  toPrecision(significantDigits: number, rounding: DecimalRounding): string;

  toSignificantDigits(significantDigits?: number): Decimal;
  toSignificantDigits(significantDigits: number, rounding: DecimalRounding): Decimal;
  toSD(significantDigits?: number): Decimal;
  toSD(significantDigits: number, rounding: DecimalRounding): Decimal;

  toString(): string;

  truncated(): Decimal;
  trunc(): Decimal;

  valueOf(): string;

  static abs(x: DecimalValue): Decimal;
  static acos(x: DecimalValue): Decimal;
  static acosh(x: DecimalValue): Decimal;
  static add(x: DecimalValue, y: DecimalValue): Decimal;
  static asin(x: DecimalValue): Decimal;
  static asinh(x: DecimalValue): Decimal;
  static atan(x: DecimalValue): Decimal;
  static atanh(x: DecimalValue): Decimal;
  static atan2(y: DecimalValue, x: DecimalValue): Decimal;
  static cbrt(x: DecimalValue): Decimal;
  static ceil(x: DecimalValue): Decimal;
  static clamp(x: Decimal.Value, min: Decimal.Value, max: Decimal.Value): Decimal;
  static clone(object?: DecimalConfig): DecimalConstructor;
  static config(object: DecimalConfig): DecimalConstructor;
  static cos(x: DecimalValue): Decimal;
  static cosh(x: DecimalValue): Decimal;
  static div(x: DecimalValue, y: DecimalValue): Decimal;
  static exp(x: DecimalValue): Decimal;
  static floor(x: DecimalValue): Decimal;
  static hypot(arr: DecimalValue[]): Decimal;
  static hypot(...x: DecimalValue[]): Decimal;
  static isDecimal(object: any): object is Decimal;
  static ln(x: DecimalValue): Decimal;
  static log(x: DecimalValue, base?: DecimalValue): Decimal;
  static log2(x: DecimalValue): Decimal;
  static log10(x: DecimalValue): Decimal;
  static max(arr: DecimalValue[]): Decimal;
  static max(...x: DecimalValue[]): Decimal;
  static min(arr: DecimalValue[]): Decimal;
  static min(...x: DecimalValue[]): Decimal;
  static mod(x: DecimalValue, y: DecimalValue): Decimal;
  static mul(x: DecimalValue, y: DecimalValue): Decimal;
  static noConflict(): DecimalConstructor;   // Browser only
  static pow(base: DecimalValue, exponent: DecimalValue): Decimal;
  static random(significantDigits?: number): Decimal;
  static rootn(x: DecimalValue, n: number): Decimal;
  static round(x: DecimalValue): Decimal;
  static set(object: DecimalConfig): DecimalConstructor;
  static sign(x: DecimalValue): number;
  static sin(x: DecimalValue): Decimal;
  static sinh(x: DecimalValue): Decimal;
  static sqrt(x: DecimalValue): Decimal;
  static sub(x: DecimalValue, y: DecimalValue): Decimal;
  static sum(arr: DecimalValue[]): Decimal;
  static sum(...x: DecimalValue[]): Decimal;
  static tan(x: DecimalValue): Decimal;
  static tanh(x: DecimalValue): Decimal;
  static trunc(x: DecimalValue): Decimal;

  static readonly default?: DecimalConstructor;
  static readonly Decimal?: DecimalConstructor;

  static readonly precision: number;
  static readonly rounding: DecimalRounding;
  static readonly toExpNeg: number;
  static readonly toExpPos: number;
  static readonly minE: number;
  static readonly maxE: number;
  static readonly crypto: boolean;
  static readonly modulo: DecimalModulo;
  static readonly format: DecimalFormat;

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
