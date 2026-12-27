;(function (globalScope) {
  'use strict';


  /*!
   *  decimal.js v10.6.0
   *  An arbitrary-precision Decimal type for JavaScript.
   *  https://github.com/MikeMcl/decimal.js
   *  Copyright (c) 2025 Michael Mclaughlin <M8ch88l@gmail.com>
   *  MIT Licence
   */


  // -----------------------------------  EDITABLE DEFAULTS  ------------------------------------ //


    // The maximum exponent magnitude.
    // The limit on the value of `toExpNeg`, `toExpPos`, `minE` and `maxE`.
  var EXP_LIMIT = 9e15,                      // 0 to 9e15

    // The limit on the value of `precision`, and on the value of the first argument to
    // `toDecimalPlaces`, `toExponential`, `toFixed`, `toPrecision` and `toSignificantDigits`.
    MAX_DIGITS = 1e9,                        // 0 to 1e9

    // Base conversion alphabet.
    NUMERALS = '0123456789abcdef',

    // Pi (1025 digits).
    PI = '3.1415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679821480865132823066470938446095505822317253594081284811174502841027019385211055596446229489549303819644288109756659334461284756482337867831652712019091456485669234603486104543266482133936072602491412737245870066063155881748815209209628292540917153643678925903600113305305488204665213841469519415116094330572703657595919530921861173819326117931051185480744623799627495673518857527248912279381830119491298336733624406566430860213949463952247371907021798609437027705392171762931767523846748184676694051320005681271452635608277857713427577896091736371787214684409012249534301465495853710507922796892589235420199561121290219608640344181598136297747713099605187072113499999983729780499510597317328160963185950244594553469083026425223082533446850352619311881710100031378387528865875332083814206171776691473035982534904287554687311595628638823537875937519577818577805321712268066130019278766111959092164201989380952572010654858632789',


    // The initial configuration properties of the Decimal constructor.
    DEFAULTS = {

      // These values must be integers within the stated ranges (inclusive).
      // Most of these values can be changed at run-time using the `Decimal.config` method.

      // The maximum number of significant digits of the result of a calculation or base conversion.
      // E.g. `Decimal.config({ precision: 20 });`
      precision: 20,                         // 1 to MAX_DIGITS

      // The rounding mode used when rounding to `precision`.
      //
      // ROUND_UP         0 Away from zero.
      // ROUND_DOWN       1 Towards zero.
      // ROUND_CEIL       2 Towards +Infinity.
      // ROUND_FLOOR      3 Towards -Infinity.
      // ROUND_HALF_UP    4 Towards nearest neighbour. If equidistant, up.
      // ROUND_HALF_DOWN  5 Towards nearest neighbour. If equidistant, down.
      // ROUND_HALF_EVEN  6 Towards nearest neighbour. If equidistant, towards even neighbour.
      // ROUND_HALF_CEIL  7 Towards nearest neighbour. If equidistant, towards +Infinity.
      // ROUND_HALF_FLOOR 8 Towards nearest neighbour. If equidistant, towards -Infinity.
      //
      // E.g.
      // `Decimal.rounding = 4;`
      // `Decimal.rounding = Decimal.ROUND_HALF_UP;`
      rounding: 4,                           // 0 to 8

      // The modulo mode used when calculating the modulus: a mod n.
      // The quotient (q = a / n) is calculated according to the corresponding rounding mode.
      // The remainder (r) is calculated as: r = a - n * q.
      //
      // UP         0 The remainder is positive if the dividend is negative, else is negative.
      // DOWN       1 The remainder has the same sign as the dividend (JavaScript %).
      // FLOOR      3 The remainder has the same sign as the divisor (Python %).
      // HALF_EVEN  6 The IEEE 754 remainder function.
      // EUCLID     9 Euclidian division. q = sign(n) * floor(a / abs(n)). Always positive.
      //
      // Truncated division (1), floored division (3), the IEEE 754 remainder (6), and Euclidian
      // division (9) are commonly used for the modulus operation. The other rounding modes can also
      // be used, but they may not give useful results.
      modulo: 1,                             // 0 to 9

      // The exponent value at and beneath which `toString` returns exponential notation.
      // JavaScript numbers: -7
      toExpNeg: -7,                          // 0 to -EXP_LIMIT

      // The exponent value at and above which `toString` returns exponential notation.
      // JavaScript numbers: 21
      toExpPos:  21,                         // 0 to EXP_LIMIT

      // The minimum exponent value, beneath which underflow to zero occurs.
      // JavaScript numbers: -324  (5e-324)
      minE: -EXP_LIMIT,                      // -1 to -EXP_LIMIT

      // The maximum exponent value, above which overflow to Infinity occurs.
      // JavaScript numbers: 308  (1.7976931348623157e+308)
      maxE: EXP_LIMIT,                       // 1 to EXP_LIMIT

      // Whether to use cryptographically-secure random number generation, if available.
      crypto: false,                         // true/false

      // The format of the string returned by `toFormat`.
      // The sizes are integers, 0 to MAX_DIGITS. If a size is 0 the digits are not grouped, except
      // that if `secondaryGroupSize` is 0 then `groupSize` is used for all the integer digits.
      format: {
        prefix: '',
        negativeSign: '-',
        positiveSign: '',
        groupSeparator: ',',
        groupSize: 3,
        secondaryGroupSize: 0,
        decimalSeparator: '.',
        fractionGroupSeparator: '',
        fractionGroupSize: 0,
        suffix: ''
      }
    },


  // ----------------------------------- END OF EDITABLE DEFAULTS ------------------------------- //


    Decimal, inexact, intPowTruncated, noConflict, ONE,

    decimalError = '[DecimalError] ',
    invalidArgument = decimalError + 'Invalid argument: ',
    precisionLimitExceeded = decimalError + 'Precision limit exceeded',
    cryptoUnavailable = decimalError + 'crypto unavailable',
    tag = '[object Decimal]',

    mathfloor = Math.floor,
    mathpow = Math.pow,

    isBinary = /^0b([01]+(\.[01]*)?|\.[01]+)(p[+-]?\d+)?$/i,
    isHex = /^0x([0-9a-f]+(\.[0-9a-f]*)?|\.[0-9a-f]+)(p[+-]?\d+)?$/i,
    isOctal = /^0o([0-7]+(\.[0-7]*)?|\.[0-7]+)(p[+-]?\d+)?$/i,
    isDecimal = /^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i,

    BASE = 1e7,
    LOG_BASE = 7,
    MAX_SAFE_INTEGER = 9007199254740991,

    // The limit on the argument to `rootn`. It must be less than 2^31 as `checkInt32` is used.
    MAX_ROOT_DEGREE = 1e9,

    // The limit on the number of times an inverse trigonometric function halves its angle, and on
    // the number of halvings an inverse hyperbolic function adds to those for a large angle.
    // It must be at most 53, so that 2 to the power of it is exact.
    MAX_HALVINGS = 50,

    LOG10_2 = 0.3010299956639812,  // log[10](2)
    LOG10_5 = 0.6989700043360189,  // log[10](5)
    LOG10_E = 0.4342944819032518,  // log[10](e) = 1/ln(10)

    // The digits of ln(10), as an array of base 1e7 words. See `getLn10`.
    LN10 = [],

    PI_PRECISION = PI.length - 1,

    // Decimal.prototype object
    // Each instance shadows its `constructor` property by assignment, which would throw if it were
    // read-only, so it is inherited, not its own property, to allow Decimal.prototype to be frozen.
    P = new function () {};

  P.toStringTag = tag;


  // Decimal prototype methods


  /*
   *  absoluteValue             abs
   *  ceil
   *  clampedTo                 clamp
   *  comparedTo                cmp
   *  cosine                    cos
   *  cubeRoot                  cbrt
   *  decimalPlaces             dp
   *  dividedBy                 div
   *  dividedToIntegerBy        divToInt
   *  equals                    eq
   *  floor
   *  greaterThan               gt
   *  greaterThanOrEqualTo      gte
   *  hyperbolicCosine          cosh
   *  hyperbolicSine            sinh
   *  hyperbolicTangent         tanh
   *  inverseCosine             acos
   *  inverseHyperbolicCosine   acosh
   *  inverseHyperbolicSine     asinh
   *  inverseHyperbolicTangent  atanh
   *  inverseSine               asin
   *  inverseTangent            atan
   *  isFinite
   *  isInteger                 isInt
   *  isNaN
   *  isNegative                isNeg
   *  isPositive                isPos
   *  isZero
   *  lessThan                  lt
   *  lessThanOrEqualTo         lte
   *  logarithm                 log
   *  minus                     sub
   *  modulo                    mod
   *  naturalExponential        exp
   *  naturalLogarithm          ln
   *  negated                   neg
   *  plus                      add
   *  precision                 sd
   *  rootn
   *  round
   *  sine                      sin
   *  squareRoot                sqrt
   *  tangent                   tan
   *  times                     mul
   *  toBigInt
   *  toBinary
   *  toDecimalPlaces           toDP
   *  toExponential
   *  toFixed
   *  toFormat
   *  toFraction
   *  toHexadecimal             toHex
   *  toNearest
   *  toNumber
   *  toOctal
   *  toPower                   pow
   *  toPrecision
   *  toSignificantDigits       toSD
   *  toString
   *  truncated                 trunc
   *  valueOf                   toJSON
   */


  /*
   * Return a new Decimal whose value is the absolute value of this Decimal.
   *
   */
  P.absoluteValue = P.abs = function () {
    var x = new this.constructor(this);
    if (x.s < 0) x.s = 1;
    return finalise(x);
  };


  /*
   * Return a new Decimal whose value is the value of this Decimal rounded to a whole number in the
   * direction of positive Infinity.
   *
   */
  P.ceil = function () {
    return finalise(new this.constructor(this), this.e + 1, 2);
  };


  /*
   * Return a new Decimal whose value is the value of this Decimal clamped to the range
   * delineated by `min` and `max`.
   *
   * min {number|string|bigint|Decimal}
   * max {number|string|bigint|Decimal}
   *
   */
  P.clampedTo = P.clamp = function (min, max) {
    var k,
      x = this,
      Ctor = x.constructor;
    min = new Ctor(min);
    max = new Ctor(max);
    if (!min.s || !max.s) return new Ctor(NaN);
    if (min.gt(max)) throw Error(invalidArgument + max);
    k = x.cmp(min);
    return k < 0 ? min : x.cmp(max) > 0 ? max : new Ctor(x);
  };


  /*
   * Return
   *   1    if the value of this Decimal is greater than the value of `y`,
   *  -1    if the value of this Decimal is less than the value of `y`,
   *   0    if they have the same value,
   *   NaN  if the value of either Decimal is NaN.
   *
   * If `tolerance` is given, the values are considered to be the same if they differ by no more than
   * `tolerance`. The difference is not rounded. This also applies to the `eq`, `gt`, `gte`, `lt` and
   * `lte` methods.
   *
   * y {number|string|bigint|Decimal}
   * [tolerance] {number|string|bigint|Decimal} Non-negative.
   *
   */
  P.comparedTo = P.cmp = function (y, tolerance) {
    var x = this;

    y = new x.constructor(y);

    return tolerance === void 0 ? compareTo(x, y) : compareWithin(x, y, tolerance);
  };


  /*
   * Return a new Decimal whose value is the cosine of the value in radians of this Decimal.
   *
   * Domain: [-Infinity, Infinity]
   * Range: [-1, 1]
   *
   * cos(0)         = 1
   * cos(-0)        = 1
   * cos(Infinity)  = NaN
   * cos(-Infinity) = NaN
   * cos(NaN)       = NaN
   *
   */
  P.cosine = P.cos = function () {
    var x = this,
      Ctor = x.constructor;

    if (!x.d) return new Ctor(NaN);

    // cos(0) = cos(-0) = 1
    if (!x.d[0]) return new Ctor(1);

    return trig(Ctor, x, cosine);
  };


  /*
   *
   * Return a new Decimal whose value is the cube root of the value of this Decimal, rounded to
   * `precision` significant digits using rounding mode `rounding`.
   *
   *  cbrt(0)  =  0
   *  cbrt(-0) = -0
   *  cbrt(1)  =  1
   *  cbrt(-1) = -1
   *  cbrt(N)  =  N
   *  cbrt(-I) = -I
   *  cbrt(I)  =  I
   *
   * Math.cbrt(x) = (x < 0 ? -Math.pow(-x, 1/3) : Math.pow(x, 1/3))
   *
   */
  P.cubeRoot = P.cbrt = function () {
    var x = this,
      Ctor = x.constructor;

    // Not ±0, ±Infinity or NaN?
    return new Ctor(x.d && x.d[0] ? root(x, 3, Ctor.precision, Ctor.rounding) : x);
  };


  /*
   * Return the number of decimal places of the value of this Decimal.
   *
   */
  P.decimalPlaces = P.dp = function () {
    var w,
      d = this.d,
      n = NaN;

    if (d) {
      w = d.length - 1;
      n = (w - mathfloor(this.e / LOG_BASE)) * LOG_BASE;

      // Subtract the number of trailing zeros of the last word.
      w = d[w];
      if (w) for (; w % 10 == 0; w /= 10) n--;
      if (n < 0) n = 0;
    }

    return n;
  };


  /*
   *  n / 0 = I
   *  n / N = N
   *  n / I = 0
   *  0 / n = 0
   *  0 / 0 = N
   *  0 / N = N
   *  0 / I = 0
   *  N / n = N
   *  N / 0 = N
   *  N / N = N
   *  N / I = N
   *  I / n = I
   *  I / 0 = I
   *  I / N = N
   *  I / I = N
   *
   * Return a new Decimal whose value is the value of this Decimal divided by `y`, rounded to
   * `precision` significant digits using rounding mode `rounding`.
   *
   */
  P.dividedBy = P.div = function (y) {
    var x = this,
      Ctor = x.constructor;
    return new Ctor(divide(x, new Ctor(y), Ctor.precision, Ctor.rounding));
  };


  /*
   * Return a new Decimal whose value is the integer part of dividing the value of this Decimal
   * by the value of `y`, rounded to `precision` significant digits using rounding mode `rounding`.
   *
   */
  P.dividedToIntegerBy = P.divToInt = function (y) {
    var x = this,
      Ctor = x.constructor;
    return new Ctor(roundTo(divide(x, new Ctor(y), 0, 1, 1), Ctor.precision, Ctor.rounding));
  };


  /*
   * Return true if the value of this Decimal is equal to the value of `y`, otherwise return false.
   * See `comparedTo` for `tolerance`.
   *
   */
  P.equals = P.eq = function (y, tolerance) {
    return this.cmp(y, tolerance) === 0;
  };


  /*
   * Return a new Decimal whose value is the value of this Decimal rounded to a whole number in the
   * direction of negative Infinity.
   *
   */
  P.floor = function () {
    return finalise(new this.constructor(this), this.e + 1, 3);
  };


  /*
   * Return true if the value of this Decimal is greater than the value of `y`, otherwise return
   * false. See `comparedTo` for `tolerance`.
   *
   */
  P.greaterThan = P.gt = function (y, tolerance) {
    return this.cmp(y, tolerance) > 0;
  };


  /*
   * Return true if the value of this Decimal is greater than or equal to the value of `y`,
   * otherwise return false. See `comparedTo` for `tolerance`.
   *
   */
  P.greaterThanOrEqualTo = P.gte = function (y, tolerance) {
    var k = this.cmp(y, tolerance);
    return k == 1 || k === 0;
  };


  /*
   * Return a new Decimal whose value is the hyperbolic cosine of the value of this Decimal.
   *
   * Domain: [-Infinity, Infinity]
   * Range: [1, Infinity]
   *
   * cosh(x) = 1 + 2*sinh^2(x/2)
   *
   * cosh(0)         = 1
   * cosh(-0)        = 1
   * cosh(Infinity)  = Infinity
   * cosh(-Infinity) = Infinity
   * cosh(NaN)       = NaN
   *
   */
  P.hyperbolicCosine = P.cosh = function () {
    var x = this,
      Ctor = x.constructor,
      p = Ctor.precision;

    if (!x.isFinite()) return new Ctor(x.s ? 1 / 0 : NaN);
    if (x.isZero()) return new Ctor(1);

    // If abs(x) > (maxE + 4) * ln(10), then cosh(x) > e^abs(x) / 2 > 10^(maxE + 1), so it
    // overflows. See `P.sinh`.
    if (x.abs().gt((Ctor.maxE + 4) / LOG10_E)) return new Ctor(1 / 0);

    // If x is tiny, cosh(x) - 1 < x^2 is too small to reach a rounding boundary, so use 1 nudged up.
    // As in `trig`, if p + 1 <= -2 * x.e - 3, then x^2 < 10^-(p+2), and both cosh(x) and the nudged 1
    // are between 1 and 1 + 5 * 10^-p, the lowest rounding boundary above it. The nudged 1 is exact.
    if (p + 1 <= -2 * x.e - 3) {
      return new Ctor(roundTo(plus(ONE, '1e-' + (p + 2), p), p, Ctor.rounding, true));
    }

    return correctlyRound(Ctor, x, hyperbolicCosine, 1);
  };


  /*
   * Return a new Decimal whose value is the hyperbolic sine of the value of this Decimal.
   *
   * Domain: [-Infinity, Infinity]
   * Range: [-Infinity, Infinity]
   *
   * sinh(x) = x + x^3/3! + x^5/5! + x^7/7! + ...
   *
   * sinh(0)         = 0
   * sinh(-0)        = -0
   * sinh(Infinity)  = Infinity
   * sinh(-Infinity) = -Infinity
   * sinh(NaN)       = NaN
   *
   */
  P.hyperbolicSine = P.sinh = function () {
    var x = this,
      Ctor = x.constructor;

    if (!x.isFinite() || x.isZero()) return new Ctor(x);

    // If abs(x) > (maxE + 4) * ln(10), then abs(sinh(x)) > e^abs(x) / 2.01 > 10^(maxE + 1), so it
    // overflows. As a double, converted to a Decimal by `gt`, (maxE + 4) * ln(10) differs from its
    // exact value by less than 6, so the margin of more than 2 * ln(10) is needed. `cosh` and
    // `hyperbolicSine` rely on this bound.
    if (x.abs().gt((Ctor.maxE + 4) / LOG10_E)) return new Ctor(x.s / 0);

    // If x is tiny, sinh(x) rounds as tan(x) does, as both are further from zero than x by less than
    // abs(x)^3/2. `trig` has the same condition.
    if (Math.max(Ctor.precision + 1, x.sd()) <= -2 * x.e - 3) return trig(Ctor, x, tangent);

    return correctlyRound(Ctor, x, hyperbolicSine, x.s);
  };


  /*
   * Return a new Decimal whose value is the hyperbolic tangent of the value of this Decimal.
   *
   * Domain: [-Infinity, Infinity]
   * Range: [-1, 1]
   *
   * tanh(x) = sinh(x) / sqrt(1 + sinh^2(x))
   *
   * tanh(0)         = 0
   * tanh(-0)        = -0
   * tanh(Infinity)  = 1
   * tanh(-Infinity) = -1
   * tanh(NaN)       = NaN
   *
   */
  P.hyperbolicTangent = P.tanh = function () {
    var r,
      x = this,
      Ctor = x.constructor,
      p = Ctor.precision;

    if (!x.isFinite()) return new Ctor(x.s);
    if (x.isZero()) return new Ctor(x);

    // If x is tiny, tanh(x) rounds as sin(x) does, as both are nearer to zero than x by less than
    // abs(x)^3/2. `trig` has the same condition.
    if (Math.max(p + 1, x.sd()) <= -2 * x.e - 3) return trig(Ctor, x, sine);

    // 1 - abs(tanh(x)) < 2e^(-2abs(x)), which if abs(x) > (p + 2) * ln(10) / 2 + 0.35 is less than
    // 10^-(p+2), so abs(tanh(x)) and 1 nudged down are both between 1 - 5 * 10^-(p+1), the highest
    // rounding boundary below 1, and 1. So use 1 nudged down, with the sign of x. It is exact.
    if (compareTo(toPositive(x), toF((p + 2) / LOG10_E / 2 + 0.35)) > 0) {
      r = minus(ONE, '1e-' + (p + 2), p);
      r.s = x.s;
      return new Ctor(roundTo(r, p, Ctor.rounding, true));
    }

    return correctlyRound(Ctor, x, hyperbolicTangent, x.s);
  };


  /*
   * Return a new Decimal whose value is the arccosine (inverse cosine) in radians of the value of
   * this Decimal.
   *
   * Domain: [-1, 1]
   * Range: [0, pi]
   *
   * acos(x) = 2*acot(sqrt((1 + x)/(1 - x)))
   *
   * acos(0)       = pi/2
   * acos(-0)      = pi/2
   * acos(1)       = 0
   * acos(-1)      = pi
   * acos(1/2)     = pi/3
   * acos(-1/2)    = 2*pi/3
   * acos(|x| > 1) = NaN
   * acos(NaN)     = NaN
   *
   */
  P.inverseCosine = P.acos = function () {
    var x = this,
      Ctor = x.constructor,
      k = x.abs().cmp(1);

    if (k !== -1) {
      return k === 0
        // |x| is 1
        ? x.isNeg() ? getAngle(Ctor, 1, 1) : new Ctor(0)
        // |x| > 1 or x is NaN
        : new Ctor(NaN);
    }

    if (x.isZero()) return getAngle(Ctor, 0.5, 1);

    return correctlyRound(Ctor, x, arccosine, 1);
  };


  /*
   * Return a new Decimal whose value is the inverse of the hyperbolic cosine of the value of this
   * Decimal.
   *
   * Domain: [1, Infinity]
   * Range: [0, Infinity]
   *
   * acosh(x) = 2*acoth(sqrt((x + 1)/(x - 1)))
   *
   * acosh(x < 1)     = NaN
   * acosh(NaN)       = NaN
   * acosh(Infinity)  = Infinity
   * acosh(-Infinity) = NaN
   * acosh(0)         = NaN
   * acosh(-0)        = NaN
   * acosh(1)         = 0
   * acosh(-1)        = NaN
   *
   */
  P.inverseHyperbolicCosine = P.acosh = function () {
    var x = this,
      Ctor = x.constructor;

    if (x.lte(1)) return new Ctor(x.eq(1) ? 0 : NaN);
    if (!x.isFinite()) return new Ctor(x);

    return correctlyRound(Ctor, x, arcosh, 1);
  };


  /*
   * Return a new Decimal whose value is the inverse of the hyperbolic sine of the value of this
   * Decimal.
   *
   * Domain: [-Infinity, Infinity]
   * Range: [-Infinity, Infinity]
   *
   * asinh(x) = 2*acoth((1 + sqrt(1 + x^2))/x)    (x > 0)
   *
   * asinh(NaN)       = NaN
   * asinh(Infinity)  = Infinity
   * asinh(-Infinity) = -Infinity
   * asinh(0)         = 0
   * asinh(-0)        = -0
   *
   */
  P.inverseHyperbolicSine = P.asinh = function () {
    var x = this,
      Ctor = x.constructor;

    if (!x.isFinite() || x.isZero()) return new Ctor(x);

    // If x is tiny, asinh(x) rounds as sin(x) does, as both are nearer to zero than x by less than
    // abs(x)^3/2. `trig` has the same condition.
    if (Math.max(Ctor.precision + 1, x.sd()) <= -2 * x.e - 3) return trig(Ctor, x, sine);

    return correctlyRound(Ctor, x, arsinh, x.s);
  };


  /*
   * Return a new Decimal whose value is the inverse of the hyperbolic tangent of the value of this
   * Decimal.
   *
   * Domain: [-1, 1]
   * Range: [-Infinity, Infinity]
   *
   * atanh(x) = acoth(1/x)
   *
   * atanh(|x| > 1)   = NaN
   * atanh(NaN)       = NaN
   * atanh(Infinity)  = NaN
   * atanh(-Infinity) = NaN
   * atanh(0)         = 0
   * atanh(-0)        = -0
   * atanh(1)         = Infinity
   * atanh(-1)        = -Infinity
   *
   */
  P.inverseHyperbolicTangent = P.atanh = function () {
    var x = this,
      Ctor = x.constructor;

    if (!x.isFinite()) return new Ctor(NaN);
    if (x.e >= 0) return new Ctor(x.abs().eq(1) ? x.s / 0 : x.isZero() ? x : NaN);

    // If x is tiny, atanh(x) rounds as tan(x) does, as both are further from zero than x by less
    // than abs(x)^3/2. `trig` has the same condition.
    if (Math.max(Ctor.precision + 1, x.sd()) <= -2 * x.e - 3) return trig(Ctor, x, tangent);

    return correctlyRound(Ctor, x, artanh, x.s);
  };


  /*
   * Return a new Decimal whose value is the arcsine (inverse sine) in radians of the value of this
   * Decimal.
   *
   * Domain: [-1, 1]
   * Range: [-pi/2, pi/2]
   *
   * asin(x) = acot(sqrt(1 - x^2)/x)    (x > 0)
   *
   * asin(0)       = 0
   * asin(-0)      = -0
   * asin(1/2)     = pi/6
   * asin(-1/2)    = -pi/6
   * asin(1)       = pi/2
   * asin(-1)      = -pi/2
   * asin(|x| > 1) = NaN
   * asin(NaN)     = NaN
   *
   */
  P.inverseSine = P.asin = function () {
    var k,
      x = this,
      Ctor = x.constructor;

    if (x.isZero()) return new Ctor(x);

    k = x.abs().cmp(1);

    if (k !== -1) {
      return k === 0
        // |x| is 1
        ? getAngle(Ctor, 0.5, x.s)
        // |x| > 1 or x is NaN
        : new Ctor(NaN);
    }

    // If x is tiny, asin(x) rounds as tan(x) does, as both are x plus less than abs(x)^3/2.
    // `trig` has the same condition.
    if (Math.max(Ctor.precision + 1, x.sd()) <= -2 * x.e - 3) return trig(Ctor, x, tangent);

    return correctlyRound(Ctor, x, arcsine, x.s);
  };


  /*
   * Return a new Decimal whose value is the arctangent (inverse tangent) in radians of the value
   * of this Decimal.
   *
   * Domain: [-Infinity, Infinity]
   * Range: [-pi/2, pi/2]
   *
   * atan(x) = x - x^3/3 + x^5/5 - x^7/7 + ...
   *
   * atan(0)         = 0
   * atan(-0)        = -0
   * atan(1)         = pi/4
   * atan(-1)        = -pi/4
   * atan(Infinity)  = pi/2
   * atan(-Infinity) = -pi/2
   * atan(NaN)       = NaN
   *
   */
  P.inverseTangent = P.atan = function () {
    var x = this,
      Ctor = x.constructor;

    if (!x.s) return new Ctor(NaN);
    if (!x.d) return getAngle(Ctor, 0.5, x.s);
    if (x.isZero()) return new Ctor(x);

    // Beyond the precision of pi, calculate pi/4 as for any other argument.
    if (x.abs().eq(1) && Ctor.precision + 4 <= PI_PRECISION) return getAngle(Ctor, 0.25, x.s);

    // If x is tiny, atan(x) rounds as sin(x) does, as both are x less at most abs(x)^3/2.
    // `trig` has the same condition.
    if (Math.max(Ctor.precision + 1, x.sd()) <= -2 * x.e - 3) return trig(Ctor, x, sine);

    return correctlyRound(Ctor, x, arctangent, x.s);
  };


  /*
   * Return true if the value of this Decimal is a finite number, otherwise return false.
   *
   */
  P.isFinite = function () {
    return !!this.d;
  };


  /*
   * Return true if the value of this Decimal is an integer, otherwise return false.
   *
   */
  P.isInteger = P.isInt = function () {
    return !!this.d && mathfloor(this.e / LOG_BASE) > this.d.length - 2;
  };


  /*
   * Return true if the value of this Decimal is NaN, otherwise return false.
   *
   */
  P.isNaN = function () {
    return !this.s;
  };


  /*
   * Return true if the value of this Decimal is negative, otherwise return false.
   *
   */
  P.isNegative = P.isNeg = function () {
    return this.s < 0;
  };


  /*
   * Return true if the value of this Decimal is positive, otherwise return false.
   *
   */
  P.isPositive = P.isPos = function () {
    return this.s > 0;
  };


  /*
   * Return true if the value of this Decimal is 0 or -0, otherwise return false.
   *
   */
  P.isZero = function () {
    return !!this.d && this.d[0] === 0;
  };


  /*
   * Return true if the value of this Decimal is less than `y`, otherwise return false.
   * See `comparedTo` for `tolerance`.
   *
   */
  P.lessThan = P.lt = function (y, tolerance) {
    return this.cmp(y, tolerance) < 0;
  };


  /*
   * Return true if the value of this Decimal is less than or equal to `y`, otherwise return false.
   * See `comparedTo` for `tolerance`.
   *
   */
  P.lessThanOrEqualTo = P.lte = function (y, tolerance) {
    return this.cmp(y, tolerance) < 1;
  };


  /*
   * Return the logarithm of the value of this Decimal to the specified base, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   * If no base is specified, return log[10](arg).
   *
   * log[base](arg) = ln(arg) / ln(base)
   *
   * The result is correctly rounded.
   *
   * log[-b](a)       = NaN
   * log[0](a)        = NaN
   * log[1](a)        = NaN
   * log[NaN](a)      = NaN
   * log[Infinity](a) = NaN
   * log[b](0)        = -Infinity
   * log[b](-0)       = -Infinity
   * log[b](-a)       = NaN
   * log[b](1)        = 0
   * log[b](Infinity) = Infinity
   * log[b](NaN)      = NaN
   *
   * [base] {number|string|bigint|Decimal} The base of the logarithm.
   *
   */
  P.logarithm = P.log = function (base) {
    var isBase10, d,
      arg = this,
      Ctor = arg.constructor;

    // Default base is 10. An F, as 10 is Infinity as a Decimal if `Ctor.maxE` is 0.
    if (base == null) {
      base = toF(10);
      isBase10 = true;
    } else {
      base = new Ctor(base);
      d = base.d;

      // Return NaN if base is negative, or non-finite, or is 0 or 1.
      if (base.s < 0 || !d || !d[0] || base.eq(1)) return new Ctor(NaN);

      isBase10 = base.eq(10);
    }

    d = arg.d;

    // Is arg negative, non-finite, 0 or 1?
    if (arg.s < 0 || !d || !d[0] || arg.eq(1)) {
      return new Ctor(d && !d[0] ? -1 / 0 : arg.s != 1 ? NaN : d ? 0 : 1 / 0);
    }

    // Error bound, for use by `correctlyRound`, in units of the 5th digit after the first sd digits
    // (u5), where a relative error d is less than d * 10^(sd+5) u5:
    // ln(arg) and ln(base) calculated to sd + 10 significant digits each have a relative error less
    // than 5 * 10^-(sd+9) (see `naturalLogarithm`), and ln(10) truncated to sd + 10 digits, and the
    // quotient truncated to sd + 10 digits, each have one less than 10^-(sd+9). The total, less than
    // 1.1 * 10^-(sd+8), is less than 0.0011 u5.
    //
    // log[base](arg) is either rational, n/q, when arg^q = base^n, or transcendental
    // (Gelfond-Schneider), so only an exact result can be on a rounding boundary or have a run of
    // zeros or nines that never ends, and `isExactPower` checks for one.
    return correctlyRound(Ctor, arg, function (x, wp, b, sd) {
      b = isBase10 ? getLn10(sd + 10) : naturalLogarithm(b, sd);
      return divide(naturalLogarithm(x, sd), b, sd + 10, 1);

    // The result is negative if one of arg and base is less than 1 and the other is not.
    }, (arg.e < 0) == (base.e < 0) ? 1 : -1, base, function (t) {
      return isExactPower(base, t, arg);
    });
  };


  /*
   *  n - 0 = n
   *  n - N = N
   *  n - I = -I
   *  0 - n = -n
   *  0 - 0 = 0
   *  0 - N = N
   *  0 - I = -I
   *  N - n = N
   *  N - 0 = N
   *  N - N = N
   *  N - I = N
   *  I - n = I
   *  I - 0 = I
   *  I - N = N
   *  I - I = N
   *
   * Return a new Decimal whose value is the value of this Decimal minus `y`, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   */
  P.minus = P.sub = function (y) {
    var p, rm,
      x = this,
      Ctor = x.constructor;

    y = new Ctor(y);

    // If either is not finite...
    if (!x.d || !y.d) {

      // Return NaN if either is NaN.
      if (!x.s || !y.s) y = new Ctor(NaN);

      // Return y negated if x is finite and y is ±Infinity.
      else if (x.d) y.s = -y.s;

      // Return x if y is finite and x is ±Infinity.
      // Return x if both are ±Infinity with different signs.
      // Return NaN if both are ±Infinity with the same sign.
      else y = new Ctor(y.d || x.s !== y.s ? x : NaN);

      return y;
    }

    p = Ctor.precision;
    rm = Ctor.rounding;

    return finalise(subtractFrom(x, y, p, rm), p, rm);
  };


  /*
   *   n % 0 =  N
   *   n % N =  N
   *   n % I =  n    (or I or -I, if n does not have the sign given below)
   *   0 % n =  0    (or -0, see below)
   *  -0 % n = -0    (or 0, see below)
   *   0 % 0 =  N
   *   0 % N =  N
   *   0 % I =  0    (or -0, see below)
   *  -0 % I = -0    (or 0, see below)
   *   N % n =  N
   *   N % 0 =  N
   *   N % N =  N
   *   N % I =  N
   *   I % n =  N
   *   I % 0 =  N
   *   I % N =  N
   *   I % I =  N
   *
   * Return a new Decimal whose value is the value of this Decimal modulo `y`, rounded to
   * `precision` significant digits using rounding mode `rounding`.
   *
   * The result depends on the modulo mode, which determines the sign of the remainder:
   *
   *   0  ROUND_UP      The opposite of the sign of the dividend.
   *   1  ROUND_DOWN    The sign of the dividend.
   *   2  ROUND_CEIL    The opposite of the sign of the divisor.
   *   3  ROUND_FLOOR   The sign of the divisor.
   *   9  EUCLID        Positive.
   *
   * For the other modes, the remainder may have either sign, but has the sign of the dividend if it
   * is zero or if the divisor is infinite.
   *
   */
  P.modulo = P.mod = function (y) {
    var d, k, m, q, r, s, shift, xe, ye,
      x = this,
      Ctor = x.constructor,
      p = Ctor.precision;

    y = new Ctor(y);

    // Return NaN if x is ±Infinity or NaN, or y is NaN or ±0.
    if (!x.d || !y.s || y.d && !y.d[0]) return new Ctor(NaN);

    m = Ctor.modulo;

    // The sign of the remainder (for modes 4 to 8, only if it is zero or y is ±Infinity).
    s = m == 0 ? -x.s : m == 2 ? -y.s : m == 3 ? y.s : m == 9 ? 1 : x.s;

    // If y is ±Infinity, return x if it is zero or has the sign s, else return Infinity with sign s.
    if (!y.d) {
      if (x.d[0] && x.s != s) return new Ctor(s / 0);
      r = finalise(new Ctor(x), p, Ctor.rounding);
      r.s = s;
      return r;
    }

    // Express the gap in base 1e7 digits so it is always a safe integer.
    xe = mathfloor(x.e / LOG_BASE) - x.d.length + 1;
    ye = mathfloor(y.e / LOG_BASE) - y.d.length + 1;
    shift = xe - ye;

    // Only reduce a large gap, as for a smaller one the division below is about as fast or faster.
    // The margin of 200 base 1e7 digits beyond the length of y was found by timing.
    if (x.d[0] && shift > y.d.length + 200) {

      // Reduce the dividend modulo 2|y| by repeated squaring, preserving the parity
      // of the quotient for ROUND_HALF_EVEN.
      x = toF(x);
      x.e -= xe * LOG_BASE;
      d = times(y, 2);
      d.e -= ye * LOG_BASE;
      k = toF(BASE);

      for (; shift; shift = mathfloor(shift / 2)) {
        if (shift % 2) {
          x = times(x, k);
          x = minus(x, times(d, divide(x, d, 0, 1, 1)), p);
        }

        if (shift > 1) {
          k = times(k, k);
          k = minus(k, times(d, divide(k, d, 0, 1, 1)), p);
        }
      }

      if (x.d[0]) x.e += ye * LOG_BASE;
    }

    if (m == 9) {

      // Euclidean division: q = sign(y) * floor(x / abs(y))
      // result = x - q * y    where  0 <= result < abs(y)
      q = divide(x, toPositive(y), 0, 3, 1);
      q.s *= y.s;
    } else {
      q = divide(x, y, 0, m, 1);
    }

    r = new Ctor(roundTo(minus(x, times(y, q), p), p, Ctor.rounding));

    // The sign of a zero must not depend on the rounding mode used by the subtraction.
    if (r.isZero()) r.s = s;

    return r;
  };


  /*
   * Return a new Decimal whose value is the natural exponential of the value of this Decimal,
   * i.e. the base e raised to the power the value of this Decimal, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   *  exp(Infinity)  = Infinity
   *  exp(-Infinity) = 0
   *  exp(NaN)       = NaN
   *  exp(±0)        = 1
   *
   */
  P.naturalExponential = P.exp = function () {
    var x = this,
      Ctor = x.constructor,
      p = Ctor.precision;

    // 0/NaN/Infinity?
    if (!x.d || !x.d[0] || x.e > 17) {

      return new Ctor(x.d
        ? !x.d[0] ? 1 : x.s < 0 ? 0 : 1 / 0
        : x.s ? x.s < 0 ? 0 : x : 0 / 0);
    }

    // If |x| < 10^-(p + 2) there is no rounding boundary between 1 + x and exp(x), so return
    // 1 + x rounded. Otherwise, as the result for a tiny x has a long run of zeros or nines after
    // its first digit, getting past it would need a precision of about -x.e digits.
    // Use x itself rather than a copy, as copying an x created before minE was raised could make
    // it zero.
    if (x.e < -p - 2) return x.plus(1);

    return new Ctor(naturalExponential(x, p, Ctor.rounding));
  };


  /*
   * Return a new Decimal whose value is the natural logarithm of the value of this Decimal,
   * rounded to `precision` significant digits using rounding mode `rounding`.
   *
   *  ln(-n)        = NaN
   *  ln(0)         = -Infinity
   *  ln(-0)        = -Infinity
   *  ln(1)         = 0
   *  ln(Infinity)  = Infinity
   *  ln(-Infinity) = NaN
   *  ln(NaN)       = NaN
   *
   */
  P.naturalLogarithm = P.ln = function () {
    var x = this,
      xd = x.d,
      Ctor = x.constructor;

    // Is x negative or Infinity, NaN, 0 or 1?
    if (x.s < 0 || !xd || !xd[0] || !x.e && xd[0] == 1 && xd.length == 1) {
      return new Ctor(xd && !xd[0] ? -1 / 0 : x.s != 1 ? NaN : xd ? 0 : x);
    }

    return new Ctor(naturalLogarithm(x, Ctor.precision, Ctor.rounding));
  };


  /*
   * Return a new Decimal whose value is the value of this Decimal negated, i.e. as if multiplied by
   * -1.
   *
   */
  P.negated = P.neg = function () {
    var x = new this.constructor(this);
    x.s = -x.s;
    return finalise(x);
  };


  /*
   *  n + 0 = n
   *  n + N = N
   *  n + I = I
   *  0 + n = n
   *  0 + 0 = 0
   *  0 + N = N
   *  0 + I = I
   *  N + n = N
   *  N + 0 = N
   *  N + N = N
   *  N + I = N
   *  I + n = I
   *  I + 0 = I
   *  I + N = N
   *  I + I = I
   *
   * Return a new Decimal whose value is the value of this Decimal plus `y`, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   */
  P.plus = P.add = function (y) {
    var p, rm,
      x = this,
      Ctor = x.constructor;

    y = new Ctor(y);

    // If either is not finite...
    if (!x.d || !y.d) {

      // Return NaN if either is NaN.
      if (!x.s || !y.s) y = new Ctor(NaN);

      // Return x if y is finite and x is ±Infinity.
      // Return x if both are ±Infinity with the same sign.
      // Return NaN if both are ±Infinity with different signs.
      // Return y if x is finite and y is ±Infinity.
      else if (!x.d) y = new Ctor(y.d || x.s === y.s ? x : NaN);

      return y;
    }

    p = Ctor.precision;
    rm = Ctor.rounding;

    return finalise(addTo(x, y, p, rm), p, rm);
  };


  /*
   * Return the number of significant digits of the value of this Decimal.
   *
   * [z] {boolean|number} Whether to count integer-part trailing zeros: true, false, 1 or 0.
   *
   */
  P.precision = P.sd = function (z) {
    var k,
      x = this;

    if (z !== void 0 && z !== !!z && z !== 1 && z !== 0) throw Error(invalidArgument + z);

    if (x.d) {
      k = getPrecision(x.d);
      if (z && x.e + 1 > k) k = x.e + 1;
    } else {
      k = NaN;
    }

    return k;
  };


  /*
   * Return a new Decimal whose value is the nth root of this Decimal, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   *              n odd   n even
   *  rootn(-x)  =  -r      N
   *  rootn(0)   =   0      0
   *  rootn(-0)  =  -0      0
   *  rootn(I)   =   I      I
   *  rootn(-I)  =  -I      N
   *  rootn(N)   =   N      N
   *
   * n {number} The degree of the root. Integer, 1 to MAX_ROOT_DEGREE inclusive.
   *
   */
  P.rootn = function (n) {
    var x = this,
      d = x.d,
      Ctor = x.constructor;

    checkInt32(n, 1, MAX_ROOT_DEGREE);

    // An even root of -0 is 0, and of any other negative value is NaN.
    if (x.s < 0 && n % 2 == 0) return new Ctor(d && !d[0] ? 0 : NaN);

    // ±0, ±Infinity or NaN?
    if (!d || !d[0]) return new Ctor(x);

    return n == 1
      ? finalise(new Ctor(x), Ctor.precision, Ctor.rounding)
      : new Ctor(root(x, n, Ctor.precision, Ctor.rounding));
  };


  /*
   * Return a new Decimal whose value is the value of this Decimal rounded to a whole number using
   * rounding mode `rounding`.
   *
   */
  P.round = function () {
    var x = this,
      Ctor = x.constructor;

    return finalise(new Ctor(x), x.e + 1, Ctor.rounding);
  };


  /*
   * Return a new Decimal whose value is the sine of the value in radians of this Decimal.
   *
   * Domain: [-Infinity, Infinity]
   * Range: [-1, 1]
   *
   * sin(x) = x - x^3/3! + x^5/5! - ...
   *
   * sin(0)         = 0
   * sin(-0)        = -0
   * sin(Infinity)  = NaN
   * sin(-Infinity) = NaN
   * sin(NaN)       = NaN
   *
   */
  P.sine = P.sin = function () {
    var x = this,
      Ctor = x.constructor;

    if (!x.isFinite()) return new Ctor(NaN);
    if (x.isZero()) return new Ctor(x);

    return trig(Ctor, x, sine);
  };


  /*
   * Return a new Decimal whose value is the square root of this Decimal, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   *  sqrt(-n) =  N
   *  sqrt(N)  =  N
   *  sqrt(-I) =  N
   *  sqrt(I)  =  I
   *  sqrt(0)  =  0
   *  sqrt(-0) =  0
   *
   * The square root of negative zero is zero, not negative zero as it is for Math.sqrt, as an even
   * root is never negative. This is consistent with pow(-0, 0.5).
   *
   */
  P.squareRoot = P.sqrt = function () {
    var x = this,
      d = x.d,
      Ctor = x.constructor;

    // ±0?
    if (d && !d[0]) return new Ctor(0);

    // Negative, -Infinity or NaN?
    if (!(x.s > 0)) return new Ctor(NaN);

    return new Ctor(d ? root(x, 2, Ctor.precision, Ctor.rounding) : x);
  };


  /*
   * Return a new Decimal whose value is the tangent of the value in radians of this Decimal.
   *
   * Domain: [-Infinity, Infinity]
   * Range: [-Infinity, Infinity]
   *
   * tan(0)         = 0
   * tan(-0)        = -0
   * tan(Infinity)  = NaN
   * tan(-Infinity) = NaN
   * tan(NaN)       = NaN
   *
   */
  P.tangent = P.tan = function () {
    var x = this,
      Ctor = x.constructor;

    if (!x.isFinite()) return new Ctor(NaN);
    if (x.isZero()) return new Ctor(x);

    return trig(Ctor, x, tangent);
  };


  /*
   *  n * 0 = 0
   *  n * N = N
   *  n * I = I
   *  0 * n = 0
   *  0 * 0 = 0
   *  0 * N = N
   *  0 * I = N
   *  N * n = N
   *  N * 0 = N
   *  N * N = N
   *  N * I = N
   *  I * n = I
   *  I * 0 = N
   *  I * N = N
   *  I * I = I
   *
   * Return a new Decimal whose value is this Decimal times `y`, rounded to `precision` significant
   * digits using rounding mode `rounding`.
   *
   */
  P.times = P.mul = function (y) {
    var x = this,
      Ctor = x.constructor,
      xd = x.d,
      yd = (y = new Ctor(y)).d;

    // If either is NaN or ±Infinity...
    if (!xd || !yd) {
      y.s *= x.s;

      // Return NaN if either is NaN.
      // Return NaN if x is ±0 and y is ±Infinity, or y is ±0 and x is ±Infinity.
      // Return ±Infinity if either is ±Infinity.
      return new Ctor(!y.s || xd && !xd[0] || yd && !yd[0] ? NaN : y.s / 0);
    }

    return finalise(multiplyBy(x, y), Ctor.precision, Ctor.rounding);
  };


  if (typeof BigInt == 'function') {

    /*
     * Return the value of this Decimal as a BigInt.
     *
     * If the value is not an integer then round the value
     * to an integer using rounding mode `Decimal.rounding`.
     *
     * If the value is non-finite, return null.
     *
     */
    P.toBigInt = function () {
      var str,
        x = this,
        Ctor = x.constructor;

      if (!x.d) return null;

      // The rounded value can exceed the exponent limits.
      x = roundTo(toF(x), x.e + 1, Ctor.rounding);
      str = digitsToString(x.d);

      return BigInt((x.s < 0 ? '-' + str : str) + getZeroString(x.e + 1 - str.length));
    };
  }


  /*
   * Return a string representing the value of this Decimal in base 2, round to `sd` significant
   * digits using rounding mode `rm`.
   *
   * If the optional `sd` argument is present then return binary exponential notation.
   *
   * [sd] {number} Significant digits. Integer, 1 to MAX_DIGITS inclusive.
   * [rm] {number} Rounding mode. Integer, 0 to 8 inclusive.
   *
   */
  P.toBinary = function (sd, rm) {
    return toStringBinary(this, 2, sd, rm);
  };


  /*
   * Return a new Decimal whose value is the value of this Decimal rounded to a maximum of `dp`
   * decimal places using rounding mode `rm` or `rounding` if `rm` is omitted.
   *
   * If `dp` is omitted, return a new Decimal whose value is the value of this Decimal.
   *
   * If `dp` is negative, the value is rounded to a multiple of 10^-dp, e.g. to the nearest hundred
   * if `dp` is -2.
   *
   * [dp] {number} Decimal places. Integer, -MAX_DIGITS to MAX_DIGITS inclusive.
   * [rm] {number} Rounding mode. Integer, 0 to 8 inclusive.
   *
   */
  P.toDecimalPlaces = P.toDP = function (dp, rm) {
    var x = this,
      Ctor = x.constructor;

    x = new Ctor(x);
    if (dp === void 0) return x;

    checkInt32(dp, -MAX_DIGITS, MAX_DIGITS);

    if (rm === void 0) rm = Ctor.rounding;
    else checkInt32(rm, 0, 8);

    return finalise(x, dp + x.e + 1, rm);
  };


  /*
   * Return a string representing the value of this Decimal in exponential notation rounded to
   * `dp` fixed decimal places using rounding mode `rounding`.
   *
   * [dp] {number} Decimal places. Integer, 0 to MAX_DIGITS inclusive.
   * [rm] {number} Rounding mode. Integer, 0 to 8 inclusive.
   *
   */
  P.toExponential = function (dp, rm) {
    var str,
      x = this;

    if (dp === void 0) {
      str = toStringExponential(x);
    } else {
      checkInt32(dp, 0, MAX_DIGITS);

      if (rm === void 0) rm = x.constructor.rounding;
      else checkInt32(rm, 0, 8);

      // The rounded string can exceed the exponent limits.
      str = toStringExponential(roundTo(toF(x), dp + 1, rm), dp + 1);
    }

    return x.isNeg() && !x.isZero() ? '-' + str : str;
  };


  /*
   * Return a string representing the value of this Decimal in normal (fixed-point) notation to
   * `dp` fixed decimal places and rounded using rounding mode `rm` or `rounding` if `rm` is
   * omitted.
   *
   * As with JavaScript numbers, (-0).toFixed(0) is '0', but e.g. (-0.00001).toFixed(0) is '-0'.
   *
   * If `dp` is negative, the value is rounded to a multiple of 10^-dp, e.g. (1250).toFixed(-2) is
   * '1300' with the default rounding mode, and the result has no decimal point.
   *
   * [dp] {number} Decimal places. Integer, -MAX_DIGITS to MAX_DIGITS inclusive.
   * [rm] {number} Rounding mode. Integer, 0 to 8 inclusive.
   *
   * (-0).toFixed(0) is '0', but (-0.1).toFixed(0) is '-0'.
   * (-0).toFixed(1) is '0.0', but (-0.01).toFixed(1) is '-0.0'.
   * (-0).toFixed(3) is '0.000'.
   * (-0.5).toFixed(0) is '-0'.
   *
   */
  P.toFixed = function (dp, rm) {
    var str, y,
      x = this,
      Ctor = x.constructor;

    if (dp === void 0) {
      str = toStringFixed(x);
    } else {
      checkInt32(dp, -MAX_DIGITS, MAX_DIGITS);

      if (rm === void 0) rm = Ctor.rounding;
      else checkInt32(rm, 0, 8);

      // The rounded string can exceed the exponent limits.
      y = roundTo(new Ctor(x), dp + x.e + 1, rm);

      str = toStringFixed(y, dp + y.e + 1);
    }

    // To determine whether to add the minus sign look at the value before it was rounded,
    // i.e. look at `x` rather than `y`.
    return x.isNeg() && !x.isZero() ? '-' + str : str;
  };


  /*
   * Return a string representing the value of this Decimal in normal (fixed-point) notation,
   * rounded to `dp` decimal places using rounding mode `rm` or `rounding` if `rm` is omitted, and
   * formatted according to the properties of `options`. Any properties that are omitted are taken
   * from the `format` property of the constructor.
   *
   * If `dp` is omitted the value is not rounded.
   *
   * If `dp` is an array, [min, max], the value is rounded only if it has more than `max` decimal
   * places, and there are trailing zeros only if they are needed to give `min` decimal places.
   * Either can be omitted.
   *
   * `dp` and `rm` can be null or undefined, or left out altogether, e.g. `x.toFormat(options)`.
   *
   * [dp] {number|number[]} Decimal places. Integer or integers, -MAX_DIGITS to MAX_DIGITS inclusive.
   * [rm] {number} Rounding mode. Integer, 0 to 8 inclusive.
   * [options] {object} See `format` in DEFAULTS.
   *
   */
  P.toFormat = function (dp, rm, options) {
    var fmt, i, isNeg, k, max, min, parts, sep, size, str,
      x = this;

    if (options == null) {
      if (rm == null) {
        if (dp && typeof dp == 'object' && !isArray(dp)) {
          options = dp;
          dp = null;
        }
      } else if (typeof rm == 'object') {
        options = rm;
        rm = null;
      }
    }

    // Use the defaults for any properties missing from a `format` that was set by assignment.
    fmt = getFormat(DEFAULTS.format, x.constructor.format);
    if (options != null) fmt = getFormat(fmt, options);

    if (rm == null) rm = void 0;
    else checkInt32(rm, 0, 8);

    if (dp == null) {
      dp = void 0;
    } else if (isArray(dp)) {
      min = dp[0] == null ? -MAX_DIGITS : dp[0];
      max = dp[1] == null ? MAX_DIGITS : dp[1];
      checkInt32(min, -MAX_DIGITS, MAX_DIGITS);
      checkInt32(max, -MAX_DIGITS, MAX_DIGITS);
      if (min > max || dp.length > 2) throw Error(invalidArgument + dp);
      dp = x.d ? Math.min(Math.max(x.dp(), min), max) : min;
    }

    str = x.toFixed(dp, rm);
    isNeg = str.charAt(0) == '-';
    if (isNeg) str = str.slice(1);

    if (x.d) {
      parts = str.split('.');

      // Rounding to `max` places may leave trailing zeros. Remove those that `min` doesn't require.
      if (parts[1] && min !== void 0) {
        for (k = parts[1].length; k > min && parts[1].charAt(k - 1) == '0';) k--;
        parts[1] = parts[1].slice(0, k);
      }

      str = parts[0];
      size = fmt.groupSize;

      // `i` is the number of integer digits to the left of the primary group.
      i = str.length - size;

      if (size && i > 0) {
        sep = fmt.groupSeparator;
        size = fmt.secondaryGroupSize || size;
        k = i % size || size;
        str = parts[0].slice(0, k);
        for (; k < i; k += size) str += sep + parts[0].slice(k, k + size);
        str += sep + parts[0].slice(i);
      }

      if (parts[1]) {
        size = fmt.fractionGroupSize || parts[1].length;
        str += fmt.decimalSeparator + parts[1].slice(0, size);
        for (k = size; k < parts[1].length; k += size) {
          str += fmt.fractionGroupSeparator + parts[1].slice(k, k + size);
        }
      }
    }

    return fmt.prefix + (isNeg ? fmt.negativeSign : x.s > 0 ? fmt.positiveSign : '') + str +
      fmt.suffix;
  };


  /*
   * Return an array representing the value of this Decimal as a simple fraction with an integer
   * numerator and an integer denominator.
   *
   * The denominator will be a positive non-zero value less than or equal to the specified maximum
   * denominator. If a maximum denominator is not specified, the denominator will be the lowest
   * value necessary to represent the number exactly.
   *
   * [maxD] {number|string|bigint|Decimal} Maximum denominator. Integer >= 1 and < Infinity.
   *
   */
  P.toFraction = function (maxD) {
    var d, d0, d1, d2, e, k, n, n0, n1, q, xn, xden,
      x = this,
      xd = x.d,
      Ctor = x.constructor;

    // The exponent range is not applied to the result.
    function toDecimal(num, s) {
      var r = new Ctor(s);
      r.e = num.e;
      r.d = num.d.slice();
      return r;
    }

    if (maxD != null) {
      maxD = new Ctor(maxD);
      if (!maxD.isInt() || maxD.lt(1)) throw Error(invalidArgument + maxD);
    }

    if (!xd) return new Ctor(x);

    n1 = d0 = ONE;
    d1 = n0 = toF(0);

    // If |x| * maxD < 0.1 the nearest fraction is zero. This also means that the precision required
    // below is limited by the number of digits of x and maxD, however small x is.
    if (maxD != null && x.e + maxD.e < -2) return [new Ctor(x.s * 0), new Ctor(1)];

    d = toF(0);
    e = d.e = getPrecision(xd) - x.e - 1;
    k = e % LOG_BASE;
    d.d[0] = mathpow(10, k < 0 ? LOG_BASE + k : k);

    // d is 10**e, the minimum max-denominator needed.
    if (maxD == null || compareTo(maxD, d) > 0) maxD = e > 0 ? d : n1;

    // The precision required.
    e = Math.max(xd.length * LOG_BASE * 2, e + 1);
    if (e > MAX_DIGITS) throw Error(precisionLimitExceeded);

    n = toF(digitsToString(xd));
    xn = n;
    xden = d;

    for (;;)  {
      q = divide(n, d, 0, 1, 1);
      d2 = plus(d0, times(d1, q), e);
      if (compareTo(d2, maxD) == 1) break;
      d0 = d1;
      d1 = d2;
      d2 = n1;
      n1 = plus(n0, times(d2, q), e);
      n0 = d2;
      d2 = d;
      d = minus(n, times(d2, q), e);
      if (!d.d[0]) break;
      n = d2;
    }

    d2 = divide(minus(maxD, d0, e), d1, 0, 1, 1);
    n0 = plus(n0, times(n1, d2), e);
    d0 = plus(d0, times(d1, d2), e);

    // Determine which fraction is closer to x, n0/d0 or n1/d1, by exact comparison
    // using cross-multiplication: |n1/d1 - xn/xden| <= |n0/d0 - xn/xden| is equivalent
    // to |n1*xden - xn*d1| * d0 <= |n0*xden - xn*d0| * d1.
    return compareTo(
      times(toPositive(minus(times(n1, xden), times(xn, d1), e)), d0),
      times(toPositive(minus(times(n0, xden), times(xn, d0), e)), d1)
    ) < 1 ? [toDecimal(n1, x.s), toDecimal(d1, 1)] : [toDecimal(n0, x.s), toDecimal(d0, 1)];
  };


  /*
   * Return a string representing the value of this Decimal in base 16, round to `sd` significant
   * digits using rounding mode `rm`.
   *
   * If the optional `sd` argument is present then return binary exponential notation.
   *
   * [sd] {number} Significant digits. Integer, 1 to MAX_DIGITS inclusive.
   * [rm] {number} Rounding mode. Integer, 0 to 8 inclusive.
   *
   */
  P.toHexadecimal = P.toHex = function (sd, rm) {
    return toStringBinary(this, 16, sd, rm);
  };


  /*
   * Returns a new Decimal whose value is the nearest multiple of `y` in the direction of rounding
   * mode `rm`, or `Decimal.rounding` if `rm` is omitted, to the value of this Decimal.
   *
   * The return value will always have the same sign as this Decimal, unless either this Decimal
   * or `y` is NaN, in which case the return value will be also be NaN.
   *
   * The return value is not affected by the value of `precision`.
   *
   * y {number|string|bigint|Decimal} The magnitude to round to a multiple of.
   * [rm] {number} Rounding mode. Integer, 0 to 8 inclusive.
   *
   * 'toNearest() rounding mode not an integer: {rm}'
   * 'toNearest() rounding mode out of range: {rm}'
   *
   */
  P.toNearest = function (y, rm) {
    var x = this,
      Ctor = x.constructor;

    x = new Ctor(x);

    if (y == null) {

      // If x is not finite, return x.
      if (!x.d) return x;

      y = new Ctor(1);
      rm = Ctor.rounding;
    } else {
      y = new Ctor(y);
      if (rm === void 0) {
        rm = Ctor.rounding;
      } else {
        checkInt32(rm, 0, 8);
      }

      // If x is not finite, return x if y is not NaN, else NaN.
      if (!x.d) return y.s ? x : y;

      // If y is not finite, return Infinity with the sign of x if y is Infinity, else NaN.
      if (!y.d) {
        if (y.s) y.s = x.s;
        return y;
      }
    }

    // If y is not zero, calculate the nearest multiple of y to x.
    if (y.d[0]) {

      // The multiples of y are the same as the multiples of abs(y), so ignore the sign of y to
      // prevent it from reversing the direction of directional rounding modes.
      y.s = 1;

      x = new Ctor(times(y, divide(x, y, 0, rm, 1)));

    // If y is zero, return zero with the sign of x.
    } else {
      y.s = x.s;
      x = y;
    }

    return x;
  };


  /*
   * Return the value of this Decimal converted to a number primitive.
   * Zero keeps its sign.
   *
   */
  P.toNumber = function () {
    return +this;
  };


  /*
   * Return a string representing the value of this Decimal in base 8, round to `sd` significant
   * digits using rounding mode `rm`.
   *
   * If the optional `sd` argument is present then return binary exponential notation.
   *
   * [sd] {number} Significant digits. Integer, 1 to MAX_DIGITS inclusive.
   * [rm] {number} Rounding mode. Integer, 0 to 8 inclusive.
   *
   */
  P.toOctal = function (sd, rm) {
    return toStringBinary(this, 8, sd, rm);
  };


  /*
   * Return a new Decimal whose value is the value of this Decimal raised to the power `y`, rounded
   * to `precision` significant digits using rounding mode `rounding`.
   *
   * ECMAScript compliant.
   *
   *   pow(x, NaN)                           = NaN
   *   pow(x, ±0)                            = 1

   *   pow(NaN, non-zero)                    = NaN
   *   pow(abs(x) > 1, +Infinity)            = +Infinity
   *   pow(abs(x) > 1, -Infinity)            = +0
   *   pow(abs(x) == 1, ±Infinity)           = NaN
   *   pow(abs(x) < 1, +Infinity)            = +0
   *   pow(abs(x) < 1, -Infinity)            = +Infinity
   *   pow(+Infinity, y > 0)                 = +Infinity
   *   pow(+Infinity, y < 0)                 = +0
   *   pow(-Infinity, odd integer > 0)       = -Infinity
   *   pow(-Infinity, even integer > 0)      = +Infinity
   *   pow(-Infinity, odd integer < 0)       = -0
   *   pow(-Infinity, even integer < 0)      = +0
   *   pow(+0, y > 0)                        = +0
   *   pow(+0, y < 0)                        = +Infinity
   *   pow(-0, odd integer > 0)              = -0
   *   pow(-0, even integer > 0)             = +0
   *   pow(-0, odd integer < 0)              = -Infinity
   *   pow(-0, even integer < 0)             = +Infinity
   *   pow(finite x < 0, finite non-integer) = NaN
   *
   * For non-integer or very large exponents pow(x, y) is calculated using
   *
   *   x^y = exp(y*ln(x))
   *
   * The result is correctly rounded.
   *
   * y {number|string|bigint|Decimal} The power to which to raise this Decimal.
   *
   */
  P.toPower = P.pow = function (y) {
    var e, k, p, r, rm, rn, s,
      Ctor = this.constructor,
      x = new Ctor(this),
      yn = +(y = new Ctor(y));

    // Either ±Infinity, NaN or ±0?
    // Only the parity and sign of a finite y, and whether abs(x) is below or above 1, matter here.
    if (!x.d || !y.d || !x.d[0] || !y.d[0]) {
      return new Ctor(mathpow(
        x.d && x.d[0] ? 1 + x.abs().cmp(1) / 2 : +x,
        y.d && y.d[0] ? y.s * (y.isInt() && isOdd(y) ? 1 : 2) : yn
      ));
    }

    if (x.eq(1)) return x;

    p = Ctor.precision;
    rm = Ctor.rounding;

    if (y.eq(1)) return finalise(x, p, rm);

    // y exponent
    e = mathfloor(y.e / LOG_BASE);

    // If y is a small integer use the 'exponentiation by squaring' algorithm.
    // Calculate x^k to sd = p + e significant digits plus guard digits, starting with e = 0. If no
    // value was truncated, x^k is exact, so round it, or for a negative y divide 1 by it, which is
    // also correctly rounded. Otherwise, as `trig` does, check the 5 digits after sd,
    // which by the error bound in `intPow` are correct to within one unit in the last of them,
    // and if the result may be at or near a rounding boundary, recalculate it with more digits.
    // This ends, as with enough digits nothing is truncated.
    if (e >= y.d.length - 1 && (k = yn < 0 ? -yn : yn) <= MAX_SAFE_INTEGER) {
      for (e = 0;;) {
        r = intPow(x, k, p + e);

        if (!intPowTruncated) {
          return new Ctor(y.s < 0 ? divide(ONE, r, p, rm) : roundTo(r, p, rm));
        }

        // 1/r is truncated to the 5 digits after sd. As r has a relative error less than
        // 10^-(sd+5), so does 1/r, to first order.
        if (y.s < 0) r = divide(ONE, r, p + e + 5, 1);

        // After the first check only a run of zeros or nines matters, so pass 1 as the rounding
        // mode.
        if (!checkRoundingDigits(r.d, p + e, e ? 1 : rm)) return new Ctor(roundTo(r, p, rm));

        e += e ? x.sd() + 10 : 10;
      }
    }

    s = x.s;

    // if x is negative
    if (s < 0) {

      // if y is not an integer
      if (e < y.d.length - 1) return new Ctor(NaN);

      // Result is positive if x is negative and the last digit of integer y is even.
      if (!isOdd(y)) s = 1;

      // if x.eq(-1)
      if (x.e == 0 && x.d[0] == 1 && x.d.length == 1) {
        x.s = s;
        return x;
      }
    }

    // x^y = exp(r), where r = y*ln(x), which has the sign of y if x > 1, otherwise the opposite sign.
    x.s = 1;

    // Estimate log10(abs(r)) from y and x, or from y and x - 1 if x is near 1, as then ln(x) is
    // about x - 1, and +x may be 1. The error is far less than 0.001.
    if ((x.e == 0 || x.e == -1) && Math.abs(+x - 1) < 1e-3) {
      e = minus(x, 1, p);
      e = e.e + 1 + Math.log('0.' + digitsToString(e.d).slice(0, 15)) * LOG10_E;
    } else {
      e = Math.log(Math.abs(Math.log('0.' + digitsToString(x.d).slice(0, 15)) +
        (x.e + 1) / LOG10_E)) * LOG10_E;
    }

    e += y.e + 1 + Math.log('0.' + digitsToString(y.d).slice(0, 15)) * LOG10_E;
    k = x.e < 0 ? -y.s : y.s;

    // Overflow or underflow, if abs(r) is certainly more than (maxE + 4)*ln(10) or
    // (4 - minE)*ln(10).
    if (e > Math.log((k > 0 ? Ctor.maxE + 4 : 4 - Ctor.minE) / LOG10_E) * LOG10_E + 0.01) {
      return new Ctor(k > 0 ? s / 0 : s * 0);
    }

    // Calculate ln(x) to p + k significant digits plus guard digits, where k is the number of digits
    // of the integer part of r, so that the error of ln(x) multiplied by y is small enough. See the
    // error bound below. Start with k from the estimate, and recalculate ln(x) if r has more digits.
    k = Math.max(0, mathfloor(e + 1e-3) + 1);
    r = times(y, naturalLogarithm(x, p + k));
    e = Math.max(0, r.e + 1);
    if (e > k) r = times(y, naturalLogarithm(x, p + e));
    k = e;

    // Overflow or underflow, if r is more than (maxE + 4)*ln(10) or less than (minE - 4)*ln(10).
    rn = toNumber(r);
    if (rn > (Ctor.maxE + 4) / LOG10_E || rn < (Ctor.minE - 4) / LOG10_E) {
      return new Ctor(r.s > 0 ? s / 0 : s * 0);
    }

    // If abs(r) < 10^-(p + 2), there is no rounding boundary between exp(r) and 1 + r, so round
    // 1 + r. The boundaries nearest to 1, other than 1 itself, are at least 5 * 10^-(p + 1) from it,
    // and both values are on the same side of 1, as r has the right sign.
    if (r.e < -p - 2) {
      r = plus(r, 1, p);
      r.s = s;
      return new Ctor(roundTo(r, p, rm));
    }

    e = Math.abs(rn) < 3.3 ? 1 : 0;

    // Error bound, for use by `correctlyRound`, in units of the 5th digit after the first sd digits
    // (u5), where a relative error d is less than d * 10^(sd+5) u5:
    // L = ln(x) calculated to at least W = sd + k + 10 significant digits (more on the first pass if k
    // is less than estimated) has a relative error less than 5 * 10^(1-W) (see `naturalLogarithm`),
    // and r = y*L is exact, so the error of r is less than abs(r) * 5 * 10^(1-W), which is less than
    // 5 * 10^-(sd+9) as abs(r) < 10^k. That is a relative error of exp(r) of the same size, less than
    // 0.0005 u5. By the error bound of `naturalExponential`, it adds less than 1.12 u5 if abs(r) < 0.1,
    // 0.66 u5 if abs(r) < 3.2, and 0.021 u5 otherwise, when called with sd, so call it with sd + 1 if
    // abs(r) < 3.3, which allows for r changing slightly when recalculated. Then it adds less than
    // 0.112 u5, and the total is less than 0.113 u5.
    //
    // x^y is exact only if y = n/q in lowest terms and x is the qth power of a rational number
    // (Gelfond-Schneider), so only an exact x^y can be on a rounding boundary or have a run of zeros
    // or nines that never ends, and `isExactPower` checks for one.
    return correctlyRound(Ctor, x, function (x, wp, y, sd) {
      return naturalExponential(sd == p ? r : times(y, naturalLogarithm(x, sd + k)), sd + e);
    }, s, y, function (t) {
      return isExactPower(x, y, t);
    });
  };


  /*
   * Return a string representing the value of this Decimal rounded to `sd` significant digits
   * using rounding mode `rounding`.
   *
   * Return exponential notation if `sd` is less than the number of digits necessary to represent
   * the integer part of the value in normal notation.
   *
   * [sd] {number} Significant digits. Integer, 1 to MAX_DIGITS inclusive.
   * [rm] {number} Rounding mode. Integer, 0 to 8 inclusive.
   *
   */
  P.toPrecision = function (sd, rm) {
    var str, y,
      x = this,
      Ctor = x.constructor;

    if (sd === void 0) {
      str = x.e <= Ctor.toExpNeg || x.e >= Ctor.toExpPos ? toStringExponential(x) : toStringFixed(x);
    } else {
      checkInt32(sd, 1, MAX_DIGITS);

      if (rm === void 0) rm = Ctor.rounding;
      else checkInt32(rm, 0, 8);

      // The rounded string can exceed the exponent limits.
      y = roundTo(toF(x), sd, rm);

      str = sd <= y.e || y.e <= Ctor.toExpNeg ? toStringExponential(y, sd) : toStringFixed(y, sd);
    }

    return x.isNeg() && !x.isZero() ? '-' + str : str;
  };


  /*
   * Return a new Decimal whose value is the value of this Decimal rounded to a maximum of `sd`
   * significant digits using rounding mode `rm`, or to `precision` and `rounding` respectively if
   * omitted.
   *
   * [sd] {number} Significant digits. Integer, 1 to MAX_DIGITS inclusive.
   * [rm] {number} Rounding mode. Integer, 0 to 8 inclusive.
   *
   * 'toSD() digits out of range: {sd}'
   * 'toSD() digits not an integer: {sd}'
   * 'toSD() rounding mode not an integer: {rm}'
   * 'toSD() rounding mode out of range: {rm}'
   *
   */
  P.toSignificantDigits = P.toSD = function (sd, rm) {
    var x = this,
      Ctor = x.constructor;

    if (sd === void 0) {
      sd = Ctor.precision;
      rm = Ctor.rounding;
    } else {
      checkInt32(sd, 1, MAX_DIGITS);

      if (rm === void 0) rm = Ctor.rounding;
      else checkInt32(rm, 0, 8);
    }

    return finalise(new Ctor(x), sd, rm);
  };


  /*
   * Return a string representing the value of this Decimal.
   *
   * Return exponential notation if this Decimal has a positive exponent equal to or greater than
   * `toExpPos`, or a negative exponent equal to or less than `toExpNeg`.
   *
   */
  P.toString = function () {
    var x = this,
      Ctor = x.constructor,
      str = x.e <= Ctor.toExpNeg || x.e >= Ctor.toExpPos ? toStringExponential(x) : toStringFixed(x);

    return x.isNeg() && !x.isZero() ? '-' + str : str;
  };


  /*
   * Return a new Decimal whose value is the value of this Decimal truncated to a whole number.
   *
   */
  P.truncated = P.trunc = function () {
    return finalise(new this.constructor(this), this.e + 1, 1);
  };


  /*
   * Return a string representing the value of this Decimal.
   * Unlike `toString`, negative zero will include the minus sign.
   *
   */
  P.valueOf = P.toJSON = function () {
    var x = this,
      Ctor = x.constructor,
      str = x.e <= Ctor.toExpNeg || x.e >= Ctor.toExpPos ? toStringExponential(x) : toStringFixed(x);

    return x.isNeg() ? '-' + str : str;
  };


  // Helper functions for Decimal.prototype (P) and/or Decimal methods, and their callers.


  /*
   *  addAll                   compareWithin, sum
   *  addTo                    P.plus, plus, subtractFrom
   *  arccosine                P.inverseCosine
   *  arccotangent             arccosine, arcsine, arctangent, arctangent2
   *  arcosh                   P.inverseHyperbolicCosine
   *  arcoth                   arcosh, arsinh, artanh
   *  arcsine                  P.inverseSine
   *  arctangent               P.inverseTangent
   *  arctangent2              atan2
   *  argumentList             maxOrMin, hypot, sum
   *  arsinh                   P.inverseHyperbolicSine, arcosh
   *  artanh                   P.inverseHyperbolicTangent
   *  calculateLn10            getLn10
   *  checkInt32               P.rootn, P.toDecimalPlaces, P.toExponential, P.toFixed, P.toFormat,
   *                           P.toNearest, P.toPrecision, P.toSignificantDigits, toStringBinary,
   *                           random
   *  checkRoundingDigits      P.toPower, correctlyRound, naturalExponential, naturalLogarithm,
   *                           trig
   *  compareTo                P.comparedTo, P.hyperbolicTangent, P.toFraction, compareWithin,
   *                           tangent, toLessThanHalfPi, trig
   *  compareWithin            P.comparedTo
   *  convertBase              parseNonDecimal, toStringBinary
   *  correctlyRound           P.hyperbolicCosine, P.hyperbolicSine, P.hyperbolicTangent,
   *                           P.inverseCosine, P.inverseHyperbolicCosine, P.inverseHyperbolicSine,
   *                           P.inverseHyperbolicTangent, P.inverseSine, P.inverseTangent,
   *                           P.logarithm, P.toPower, atan2
   *  cosine                   P.cosine, trig
   *  digitsToString           P.toBigInt, P.toFraction, P.toPower, factorTwosAndFives, isIntPow,
   *                           naturalExponential, naturalLogarithm, parseNonDecimal, root,
   *                           toStringExponential, toStringFixed
   *  divide                   P.dividedBy, P.dividedToIntegerBy, P.logarithm, P.modulo,
   *                           P.toFraction, P.toNearest, P.toPower, arccosine, arccotangent,
   *                           arcosh, arcoth, arcsine, arctangent, arctangent2, arsinh, artanh,
   *                           hyperbolicTangent, naturalExponential, naturalLogarithm, root,
   *                           tangent, taylorSeries, toLessThanHalfPi, toStringBinary, atan2
   *  F                        most of those that calculate a value
   *  factorTwosAndFives       isExactPower
   *  finalise                 P.absoluteValue, P.ceil, P.floor, P.minus, P.modulo, P.negated,
   *                           P.plus, P.rootn, P.round, P.times, P.toDecimalPlaces, P.toPower,
   *                           P.toSignificantDigits, P.truncated, parseNonDecimal, ceil, Decimal,
   *                           floor, random, round, trunc
   *  getAngle                 P.inverseCosine, P.inverseSine, P.inverseTangent, atan2
   *  getBase10Exponent        addAll, addTo, multiplyBy, parseNonDecimal, subtractFrom
   *  getExtraDigits           trig
   *  getFormat                P.toFormat, config
   *  getLn10                  P.logarithm, naturalLogarithm
   *  getPi                    arctangent2, tangent, toLessThanHalfPi
   *  getPrecision             P.precision, P.toFraction, correctlyRound, getExtraDigits,
   *                           parseNonDecimal, root, trig
   *  getZeroString            P.toBigInt, digitsToString, root, toStringExponential, toStringFixed
   *  hyperbolicCosine         P.hyperbolicCosine
   *  hyperbolicSine           P.hyperbolicSine, hyperbolicCosine, hyperbolicTangent
   *  hyperbolicTangent        P.hyperbolicTangent
   *  intPow                   P.toPower, isIntPow, parseNonDecimal, root
   *  isArray                  P.toFormat, argumentList
   *  isExactPower             P.logarithm, P.toPower
   *  isIntPow                 isExactPower
   *  isOdd                    P.toPower, toLessThanHalfPi
   *  maxOrMin                 max, min
   *  minus                    most of those that calculate a value
   *  multiplyBy               P.times, times
   *  naturalExponential       P.naturalExponential, P.toPower
   *  naturalLogarithm         P.logarithm, P.naturalLogarithm, P.toPower
   *  nonFiniteToString        toStringBinary, toStringExponential, toStringFixed
   *  parseDecimal             toF, Decimal
   *  parseDigits              parseDecimal, Decimal
   *  parseNonDecimal          Decimal
   *  plus                     most of those that calculate a value
   *  root                     P.cubeRoot, P.rootn, P.squareRoot, arccosine, arccotangent, arcosh,
   *                           arcoth, arcsine, arctangent2, arsinh, hyperbolicTangent,
   *                           isExactPower, tangent, hypot
   *  roundTo                  most of those that calculate a value
   *  setToZero                subtractFrom
   *  sine                     P.hyperbolicTangent, P.inverseHyperbolicSine, P.inverseTangent,
   *                           P.sine, tangent, trig
   *  subtractFrom             P.minus, addTo, minus
   *  tangent                  P.hyperbolicSine, P.inverseHyperbolicTangent, P.inverseSine,
   *                           P.tangent, trig
   *  taylorSeries             cosine, hyperbolicSine, sine
   *  times                    most of those that calculate a value
   *  tinyPow                  cosine, sine
   *  toF                      most of those that calculate a value
   *  toLessThanHalfPi         trig
   *  toNumber                 P.toPower, hyperbolicSine
   *  toPositive               P.hyperbolicTangent, P.modulo, P.toFraction, arcsine, arctangent,
   *                           arctangent2, arsinh, artanh, hyperbolicSine, root, toLessThanHalfPi,
   *                           trig
   *  toStringBinary           P.toBinary, P.toHexadecimal, P.toOctal
   *  toStringExponential      P.toExponential, P.toPrecision, P.toString, P.valueOf, toNumber
   *  toStringFixed            P.toFixed, P.toPrecision, P.toString, P.valueOf, toStringBinary
   *  trig                     P.cosine, P.hyperbolicSine, P.hyperbolicTangent,
   *                           P.inverseHyperbolicSine, P.inverseHyperbolicTangent, P.inverseSine,
   *                           P.inverseTangent, P.sine, P.tangent
   *  truncate                 intPow
   *
   *  Throws:                  P.clampedTo, P.precision, P.toFormat, P.toFraction, checkInt32,
   *                           compareWithin, getAngle, getFormat, getPi, toLessThanHalfPi, trig,
   *                           config, Decimal, random
   */


  /*
   * F, for float: an internal number, whose properties are as those of a Decimal. It is never returned
   * to the user.
   *
   * It has no methods, settings or exponent range: internal functions are passed the precision and
   * rounding mode, so that a calculation never changes a constructor, and `minE` and `maxE` are applied
   * only to the result, when it is converted by passing it to the Decimal constructor.
   *
   * s {number} Sign: -1, 1 or NaN.
   * e {number} Exponent: integer, or NaN if `d` is null.
   * d {number[]} Digits, or null for ±Infinity and NaN.
   */
  function F(s, e, d) {
    this.s = s;
    this.e = e;
    this.d = d;
  }


  // Return x + y, rounded to `p` significant digits using rounding mode `rm`. If `rm` is omitted it is
  // exact, unless the exponents of `x` and `y` are too far apart for that to matter. See `subtractFrom`.
  // `x` is a finite Decimal or F. So is `y`, or it is any value accepted by `toF`.
  function plus(x, y, p, rm) {
    y = addTo(x, toF(y), p);
    return rm === void 0 ? y : roundTo(y, p, rm);
  }


  // Return x - y. As `plus`.
  function minus(x, y, p, rm) {
    y = subtractFrom(x, toF(y), p);
    return rm === void 0 ? y : roundTo(y, p, rm);
  }


  // Return x * y. As `plus`, but always exact if `rm` is omitted.
  // The digits of `y` do not need to be copied, as `multiplyBy` does not change them.
  function times(x, y, p, rm) {
    y = multiplyBy(x, typeof y == 'object' ? new F(y.s, y.e, y.d) : toF(y));
    return rm === void 0 ? y : roundTo(y, p, rm);
  }


  // Return `y` set to `x` plus `y`. As `subtractFrom`.
  function addTo(x, y, p, rm) {
    var carry, d, e, i, k, len, xd, yd;

    // If signs differ...
    if (x.s != y.s) {
      y.s = -y.s;
      return subtractFrom(x, y, p, rm);
    }

    xd = x.d;
    yd = y.d;

    // If either is zero...
    if (!xd[0] || !yd[0]) {

      // Return x if y is zero.
      // Return y if y is non-zero.
      if (!yd[0]) {
        y.e = x.e;
        y.d = xd.slice();
      }

      return y;
    }

    // x and y are finite, non-zero numbers with the same sign.

    // Calculate base 1e7 exponents.
    k = mathfloor(x.e / LOG_BASE);
    e = mathfloor(y.e / LOG_BASE);

    xd = xd.slice();
    i = k - e;

    // If base 1e7 exponents differ...
    if (i) {

      if (i < 0) {
        d = xd;
        i = -i;
        len = yd.length;
      } else {
        d = yd;
        e = k;
        len = xd.length;
      }

      // Limit number of zeros prepended to max(ceil(p / LOG_BASE), len) + 1.
      k = Math.ceil(p / LOG_BASE);
      len = k > len ? k + 1 : len + 1;

      if (i > len) {
        i = len;
        d.length = 1;
      }

      // Prepend zeros to equalise exponents. Note: Faster to use reverse then do unshifts.
      d.reverse();
      for (; i--;) d.push(0);
      d.reverse();
    }

    len = xd.length;
    i = yd.length;

    // If yd is longer than xd, swap xd and yd so xd points to the longer array.
    if (len - i < 0) {
      i = len;
      d = yd;
      yd = xd;
      xd = d;
    }

    // Only start adding at yd.length - 1 as the further digits of xd can be left as they are.
    for (carry = 0; i;) {
      carry = (xd[--i] = xd[i] + yd[i] + carry) / BASE | 0;
      xd[i] %= BASE;
    }

    if (carry) {
      xd.unshift(carry);
      ++e;
    }

    // Remove trailing zeros.
    // No need to check for zero, as +x + +y != 0 && -x + -y != 0
    for (len = xd.length; xd[--len] == 0;) xd.pop();

    y.d = xd;
    y.e = getBase10Exponent(xd, e);

    return y;
  }


  // Return acos(x), where -1 < x < 1. For use by `correctlyRound`. This and the functions like it below
  // return an F calculated using `p` significant digits, with each value truncated to that length.
  // cot(acos(x) / 2) = sqrt((1 + x) / (1 - x))
  function arccosine(x, p) {
    x = divide(plus(x, 1, p, 1), minus(ONE, x, p, 1), p, 1);
    return times(arccotangent(root(x, 2, p, 1), p), 2, p, 1);
  }


  /*
   * Return the angle, greater than 0 and at most pi/2, whose cotangent is `c`, where c >= 0.
   * Calculated using `p` significant digits.
   *
   * cot(a/2) = cot(a) + sqrt(cot(a)^2 + 1)
   * atan(t) = t - t^3/3 + t^5/5 - t^7/7 + ...    where t = 1 / cot(a)
   *
   * Error bound, for use by `correctlyRound`:
   * The relative error, including that of `c` and of the doubling in `arccosine` and `arctangent2`, is
   * less than (3k + 7m + 75) * 10^(1-p), where k is the number of halvings and m is the number of terms.
   * In units of 10^(1-p): c has an error of at most 5, and each halving adds at most 3. Neither a
   * halving nor the final arctangent magnifies a relative error.
   * Each term is calculated to the last digit of the sum, so it adds at most 7, but as the sum may lose
   * a digit at the first subtraction, the first term may add ten times that. The division, the
   * omitted terms and the final multiplications add at most 5.
   */
  function arccotangent(c, p) {
    var i, k, r, sd, t, t2,
      n = 1;

    // Estimate the optimum number of halvings. Fewer are needed if the angle is already small.
    // As p >= 10 there are at least two if c < 10, so t <= tan(pi/8) < 0.42.
    k = Math.sqrt(p) / 2 + 1 - 3.4 * Math.max(c.e, 0);
    k = k < 0 ? 0 : Math.min(k, MAX_HALVINGS) | 0;

    for (i = k; i--;) c = plus(root(plus(times(c, c, p, 1), 1, p, 1), 2, p, 1), c, p, 1);

    r = t = divide(ONE, c, p, 1);
    t2 = times(t, t, p, 1);

    // sd is the number of digits of the next power of t that can affect r.
    while ((sd = p + t.e + t2.e + 1 - r.e) > 0) {
      t = times(t, roundTo(toF(t2), sd, 1), sd, 1);
      n += 2;
      c = divide(t, toF(n), sd, 1);
      r = n & 2 ? minus(r, c, p, 1) : plus(r, c, p, 1);
    }

    return times(r, mathpow(2, k), p, 1);
  }


  /*
   * Return acosh(x), where x > 1. For use by `correctlyRound`.
   *
   * coth(acosh(x)/2) - 1 = sqrt((x + 1)/(x - 1)) - 1 = 2/(d + sqrt(d(d + 2)))    where d = x - 1
   *
   * d is calculated exactly, so that no digits are lost if x is close to 1, and then truncated to p
   * digits. As all the values are positive, the relative error of the argument of `arcoth` is then at
   * most 5 units of 10^(1-p).
   * If 2 * x.e > p, then x^2 > 10^(p+1), and asinh(x) - acosh(x) < 1/x^2 < 10^-(p+1), which is
   * negligible as acosh(x) > 1, so use `arsinh`, which does not square x.
   */
  function arcosh(x, p) {
    var d;

    if (2 * x.e > p) return arsinh(x, p);

    d = minus(x, 1, p, 1);
    d = plus(d, root(times(d, plus(d, 2, p, 1), p, 1), 2, p, 1), p, 1);

    return times(arcoth(divide(toF(2), d, p, 1), p), 2, p, 1);
  }


  /*
   * Return the value a > 0 whose hyperbolic cotangent is 1 + d, where d > 0.
   * Calculated using `p` significant digits.
   *
   * coth(a/2) - 1 = d + sqrt(d(d + 2))    where d = coth(a) - 1
   * atanh(t) = t + t^3/3 + t^5/5 + ...    where t = tanh(a) = 1 / (1 + d)
   *
   * As `arccotangent`, but for the hyperbolic cotangent. Using coth(a) - 1 rather than coth(a) means
   * that no digits are lost when a is large, and all the values are positive.
   *
   * Error bound, for use by `correctlyRound`:
   * The relative error, including that of `d` and of the doubling or quadrupling in `arcosh` and
   * `arsinh`, is less than (3k + 7m + 20) * 10^(1-p), where k is the number of halvings and m is the
   * number of terms.
   * In units of 10^(1-p): d has an error of at most 9, and each halving adds at most 3, as all its
   * values are positive. Neither the halvings nor the series magnify the error of d, as the relative
   * condition number of a halving is between 1/2 and 1, and that of a with respect to d is
   * 1/((d + 2)a), which is less than 1. 1 + d and t add at most 2, which the series magnifies by less
   * than 1.1, as t < 0.25.
   * Each term is calculated to the last digit of the sum, so it adds at most 7. As the terms are all
   * positive, the sum, unlike that in `arccotangent`, cannot lose a digit. The final multiplications
   * add at most 3.
   */
  function arcoth(d, p) {
    var c, i, k, r, sd, t, t2,
      n = 1;

    // Estimate the optimum number of halvings, as in `arccotangent`. If d < 1, a < 1.16m + 1, where
    // m = -d.e, which may be large, so first halve it about log2(1.16m + 1) more times to make it less
    // than 1. As p >= 10 there are at least two other halvings if d < 10, so t < tanh(0.25) < 0.25,
    // and if d >= 10 then t < 1/11. So there are fewer terms than in `arccotangent`.
    k = Math.sqrt(p) / 2 + 1 - 3.4 * Math.max(d.e, 0);
    k = k < 0 ? 0 : Math.min(k, MAX_HALVINGS) | 0;
    if (d.e < 0) k += Math.log(1.16 * -d.e + 1) / Math.LN2 + 1 | 0;

    for (i = k; i--;) d = plus(d, root(times(d, plus(d, 2, p, 1), p, 1), 2, p, 1), p, 1);

    r = t = divide(ONE, plus(d, 1, p, 1), p, 1);
    t2 = times(t, t, p, 1);

    // sd is the number of digits of the next power of t that can affect r.
    while ((sd = p + t.e + t2.e + 1 - r.e) > 0) {
      t = times(t, roundTo(toF(t2), sd, 1), sd, 1);
      n += 2;
      c = divide(t, toF(n), sd, 1);
      r = plus(r, c, p, 1);
    }

    // Multiply by 2^k in parts of at most 2^53, as k may be more than 53 (see `MAX_HALVINGS`).
    for (; k > 0; k -= 53) r = times(r, mathpow(2, Math.min(k, 53)), p, 1);

    return r;
  }


  // Return asin(abs(x)), where 0 < abs(x) < 1. For use by `correctlyRound`.
  // cot(asin(x)) = sqrt(1 - x^2) / x
  function arcsine(x, p) {
    var c = root(times(minus(ONE, x, p, 1), plus(x, 1, p, 1), p, 1), 2, p, 1);
    return arccotangent(divide(c, toPositive(x), p, 1), p);
  }


  // Return atan(abs(x)), where x is non-zero. For use by `correctlyRound`.
  // cot(atan(x)) = 1 / x
  function arctangent(x, p) {
    return arccotangent(divide(ONE, toPositive(x), p, 1), p);
  }


  /*
   * Return the angle a whose tangent is abs(y/x), or if x < 0, pi - a, where x and y are finite and
   * non-zero. For use by `correctlyRound`.
   *
   * cot(a) = abs(x/y)
   * cot((pi - a)/2) = tan(a/2) = 1 / (cot(a) + sqrt(cot(a)^2 + 1))
   *
   * If x < 0, subtract a from pi if the precision of pi is sufficient, as that is faster than
   * calculating (pi - a)/2, which is at least pi/4. As pi - a > pi/2 > a, the relative error is then at
   * most 3 units of 10^(1-p) more than that of a, which with the smaller error of c is within the error
   * bound in `arccotangent`. If abs(x/y) > 10^(p+1), a < 10^-(p+1) is negligible, so it is not
   * calculated.
   *
   * The exponent of abs(x/y), and of its square, may be too large in magnitude to be exact, i.e. more
   * than 2^53. If so, abs(x/y) is either so small or so large that the angle differs from pi/2 or pi, or
   * from zero, by far less than any working precision could show, so an inexact exponent does not
   * matter. `atan2` does not use this if x > 0 and abs(x/y) is that large.
   */
  function arctangent2(x, p, y) {
    var pi,
      c = divide(toPositive(x), toPositive(y), p, 1);

    if (x.s > 0) return arccotangent(c, p);

    if (p <= PI_PRECISION) {
      pi = getPi(p, 1);
      return c.e > p ? pi : minus(pi, arccotangent(c, p), p, 1);
    }

    c = plus(root(plus(times(c, c, p, 1), 1, p, 1), 2, p, 1), c, p, 1);

    return times(arccotangent(divide(ONE, c, p, 1), p), 2, p, 1);
  }


  /*
   * Return asinh(abs(x)), where x is non-zero. For use by `correctlyRound` and `arcosh`.
   *
   * coth(asinh(x)/2) - 1 = (1 + sqrt(1 + x^2))/x - 1 = (1 + 1/(x + sqrt(x^2 + 1)))/x
   *
   * x is truncated to p digits. As all the values are positive, the relative error of the argument of
   * `arcoth` is then at most 8 units of 10^(1-p).
   * If 2 * x.e > p, then x^2 > 10^(p+1), so sqrt(x^2 + 1) is x to within a relative 10^-(p+1)/2.
   * If x.e > 2p, then x > 10^(2p+1), and coth(asinh(x)/4) - 1 is 1/sqrt(x/2) to within a relative
   * 10^-p, so use that.
   */
  function arsinh(x, p) {
    var y;

    x = roundTo(toPositive(x), p, 1);

    if (x.e > 2 * p) {
      y = divide(ONE, root(times(x, 0.5, p, 1), 2, p, 1), p, 1);
      return times(arcoth(y, p), 4, p, 1);
    }

    y = 2 * x.e > p ? x : root(plus(times(x, x, p, 1), 1, p, 1), 2, p, 1);
    y = plus(divide(ONE, plus(x, y, p, 1), p, 1), 1, p, 1);

    return times(arcoth(divide(y, x, p, 1), p), 2, p, 1);
  }


  // Return atanh(abs(x)), where 0 < abs(x) < 1. For use by `correctlyRound`.
  // coth(atanh(x)) - 1 = (1 - x)/x
  // 1 - x is calculated exactly, so that no digits are lost if x is close to 1, so the relative error
  // of the argument of `arcoth` is at most 1 unit of 10^(1-p).
  function artanh(x, p) {
    x = toPositive(x);
    return arcoth(divide(minus(ONE, x, p), x, p, 1), p);
  }


  function digitsToString(d) {
    var i, k, ws,
      indexOfLastWord = d.length - 1,
      str = '',
      w = d[0];

    if (indexOfLastWord > 0) {
      str += w;
      for (i = 1; i < indexOfLastWord; i++) {
        ws = d[i] + '';
        k = LOG_BASE - ws.length;
        if (k) str += getZeroString(k);
        str += ws;
      }

      w = d[i];
      ws = w + '';
      k = LOG_BASE - ws.length;
      if (k) str += getZeroString(k);
    } else if (w === 0) {
      return '0';
    }

    // Remove trailing zeros of last w.
    for (; w % 10 === 0;) w /= 10;

    return str + w;
  }


  /*
   * Return the digits of ln(10), as an array of base 1e7 words, the first of which is its integer part.
   * They are accurate to at least `sd` significant digits. For use by `getLn10`.
   *
   * ln(10) = 46 * atanh(1/31) + 34 * atanh(1/49) + 20 * atanh(1/161)
   * atanh(1/n) = 1/n + 1/(3n^3) + 1/(5n^5) + ...
   *
   * Each term needs only two divisions of an array by a small integer, both done in one pass, and as
   * the terms get smaller there are fewer words to divide.
   *
   * Error bound:
   * All the divisions are truncated, so each term is too small by less than 2 units of the last word.
   * There are fewer terms than digits, and at least 14 more digits than `sd`, so for any `sd` up to 1.5e9
   * the result is too small by less than 10^-(sd + 4).
   */
  function calculateLn10(sd) {
    var carry, i,
      digits = [],
      len = Math.ceil(sd / LOG_BASE) + 3;

    // Add c * atanh(1/n) to digits.
    function addArtanh(c, n) {
      var q, s,
        k = 1,
        n2 = n * n,
        r = c,
        start = 0,
        t = [];

      // The first term, t = c/n.
      for (i = 0; i < len; i++) {
        t[i] = r / n | 0;
        r = r % n * BASE;
        digits[i] = (digits[i] || 0) + t[i];
      }

      // t = t/n^2, digits = digits + t/k, where r and s are the remainders of the two divisions.
      while (start < len) {
        k += 2;

        for (i = start, r = s = 0; i < len; i++) {
          r = r * BASE + t[i];
          t[i] = q = r / n2 | 0;
          r -= q * n2;
          s = s * BASE + q;
          q = s / k | 0;
          s -= q * k;
          digits[i] += q;
        }

        // Skip the leading zero words of t. This ends the loop when they are all zero.
        while (t[start] === 0) start++;
      }
    }

    addArtanh(46, 31);
    addArtanh(34, 49);
    addArtanh(20, 161);

    // The words of digits may now be more than 1e7, so carry.
    for (i = len; --i;) {
      carry = digits[i] / BASE | 0;
      digits[i] -= carry * BASE;
      digits[i - 1] += carry;
    }

    return digits;
  }


  function checkInt32(i, min, max) {
    if (i !== ~~i || i < min || i > max) {
      throw Error(invalidArgument + i);
    }
  }


  /*
   * Return the same as `x.cmp(y)`, except return 0 if `x` and `y` differ by no more than `tolerance`.
   */
  function compareWithin(x, y, tolerance) {
    var excess, k,
      Ctor = x.constructor;

    tolerance = new Ctor(tolerance);
    if (tolerance.lt(0)) throw Error(invalidArgument + 'tolerance: ' + tolerance);
    if (tolerance.isNaN()) return NaN;

    k = compareTo(x, y);

    // Equal or NaN?
    if (!k) return k;

    // Calculate the difference minus the tolerance. The sign of the result of `addAll` is always
    // exact, and here it must not be affected by the exponent limits.
    excess = toF(k > 0 ? y : x);
    excess.s = -excess.s;
    tolerance.s = -tolerance.s;
    excess = addAll([k > 0 ? x : y, excess, tolerance], Ctor.precision, 1);

    // `excess` is NaN if the difference and the tolerance are both infinite.
    return excess.s < 0 || excess.d && !excess.d[0] ? 0 : k;
  }


  function isArray(obj) {
    return Object.prototype.toString.call(obj) == '[object Array]';
  }


  /*
   * Return a new object with the properties of `DEFAULTS.format`, each with its value in `obj`, or
   * in `base` if it is undefined in `obj`. Throw if `obj`, or any of the values in it, is invalid.
   */
  function getFormat(base, obj) {
    var k, v,
      defaults = DEFAULTS.format,
      fmt = {};

    if (!obj || typeof obj != 'object' || typeof obj.join == 'function' || obj.toStringTag === tag) {
      throw Error(invalidArgument + 'format: ' + obj);
    }

    for (k in defaults) {
      if (defaults.hasOwnProperty(k)) {
        v = obj[k];
        if (v === void 0) {
          v = base[k];
        } else if (typeof v != typeof defaults[k] ||
          typeof v == 'number' && (mathfloor(v) !== v || v < 0 || v > MAX_DIGITS)) {
          throw Error(invalidArgument + k + ': ' + v);
        }
        fmt[k] = v;
      }
    }

    return fmt;
  }


  /*
   * Return true if the rounding digits of `d`, the first of which is at index `i`, show that the
   * result may be at or near a rounding boundary, so it needs to be calculated to a higher precision.
   *
   * Check 5 rounding digits if `repeating` is null, 4 otherwise.
   * `repeating == null` if caller is `correctlyRound`, `pow` or `trig`,
   * `repeating != null` if caller is `naturalLogarithm` or `naturalExponential`.
   *
   * If `repeating` is truthy or `rm < 4`, look for [99]999, [50]000 or [00]000, otherwise look for
   * [49]999, [50]000 or [00]000.
   *
   * In a check after the first, the first rounding digit is no longer in the window, so whatever the
   * rounding mode only runs of nines or zeros matter: pass a truthy `repeating` or, if `repeating`
   * is null, pass `rm` as 1.
   */
  function checkRoundingDigits(d, i, rm, repeating) {
    var di, k, r, rd;

    // Get the length of the first word of the array d.
    for (k = d[0]; k >= 10; k /= 10) --i;

    // Is the rounding digit in the first word of d?
    if (--i < 0) {
      i += LOG_BASE;
      di = 0;
    } else {
      di = Math.ceil((i + 1) / LOG_BASE);
      i %= LOG_BASE;
    }

    // i is the index (0 - 6) of the rounding digit.
    // E.g. if within the word 3487563 the first rounding digit is 5,
    // then i = 4, k = 1000, rd = 3487563 % 1000 = 563
    k = mathpow(10, LOG_BASE - i);
    rd = d[di] % k | 0;

    if (repeating == null) {
      if (i < 3) {
        if (i == 0) rd = rd / 100 | 0;
        else if (i == 1) rd = rd / 10 | 0;
        r = rm < 4 && rd == 99999 || rm > 3 && rd == 49999 || rd == 50000 || rd == 0;
      } else {
        r = (rm < 4 && rd + 1 == k || rm > 3 && rd + 1 == k / 2) &&
          (d[di + 1] / k / 100 | 0) == mathpow(10, i - 2) - 1 ||
            (rd == k / 2 || rd == 0) && (d[di + 1] / k / 100 | 0) == 0;
      }
    } else {
      if (i < 4) {
        if (i == 0) rd = rd / 1000 | 0;
        else if (i == 1) rd = rd / 100 | 0;
        else if (i == 2) rd = rd / 10 | 0;
        r = (repeating || rm < 4) && rd == 9999 || !repeating && rm > 3 && rd == 4999
          || rd == 5000 || rd == 0;
      } else {
        r = ((repeating || rm < 4) && rd + 1 == k ||
        (!repeating && rm > 3) && rd + 1 == k / 2) &&
          (d[di + 1] / k / 1000 | 0) == mathpow(10, i - 3) - 1
          || (rd == k / 2 || rd == 0) && (d[di + 1] / k / 1000 | 0) == 0;
      }
    }

    return r;
  }


  // Return the same as `x.cmp(y)`, where `y` is a Decimal or an F.
  function compareTo(x, y) {
    var i, j, xdL, ydL,
      xd = x.d,
      yd = y.d,
      xs = x.s,
      ys = y.s;

    // Either NaN or ±Infinity?
    if (!xd || !yd) {
      return !xs || !ys ? NaN : xs !== ys ? xs : xd === yd ? 0 : !xd ^ xs < 0 ? 1 : -1;
    }

    // Either zero?
    if (!xd[0] || !yd[0]) return xd[0] ? xs : yd[0] ? -ys : 0;

    // Signs differ?
    if (xs !== ys) return xs;

    // Compare exponents.
    if (x.e !== y.e) return x.e > y.e ^ xs < 0 ? 1 : -1;

    xdL = xd.length;
    ydL = yd.length;

    // Compare digit by digit.
    for (i = 0, j = xdL < ydL ? xdL : ydL; i < j; ++i) {
      if (xd[i] !== yd[i]) return xd[i] > yd[i] ^ xs < 0 ? 1 : -1;
    }

    // Compare lengths.
    return xdL === ydL ? 0 : xdL > ydL ^ xs < 0 ? 1 : -1;
  }


  // Convert string of `baseIn` to an array of numbers of `baseOut`.
  // Eg. convertBase('255', 10, 16) returns [15, 15].
  // Eg. convertBase('ff', 16, 10) returns [2, 5, 5].
  function convertBase(str, baseIn, baseOut) {
    var j,
      arr = [0],
      arrL,
      i = 0,
      strL = str.length;

    for (; i < strL;) {
      for (arrL = arr.length; arrL--;) arr[arrL] *= baseIn;
      arr[0] += NUMERALS.indexOf(str.charAt(i++));
      for (j = 0; j < arr.length; j++) {
        if (arr[j] > baseOut - 1) {
          if (arr[j + 1] === void 0) arr[j + 1] = 0;
          arr[j + 1] += arr[j] / baseOut | 0;
          arr[j] %= baseOut;
        }
      }
    }

    return arr.reverse();
  }


  /*
   * Return a new Decimal whose value is fn(x, wp, y, sd) with the sign `s`, correctly rounded to
   * `Ctor.precision` significant digits using rounding mode `Ctor.rounding`.
   * `fn` is `arccosine`, `arcsine`, `arctangent`, `arctangent2`, `arcosh`, `arsinh`, `artanh`,
   * `hyperbolicCosine`, `hyperbolicSine` or `hyperbolicTangent`, and returns the absolute value of
   * acos(x), asin(x), atan(x), atan2(y, x), acosh(x), asinh(x), atanh(x), cosh(x), sinh(x) or tanh(x),
   * calculated using a working precision of wp significant digits, or `fn` is the kernel of `P.pow` or
   * `P.log`, which uses `sd` instead of `wp`.
   * `x`, and `y` if given, are finite and non-zero, and in the domain of the function.
   *
   * `isExact`, if given, is called when the result may be at or near a rounding boundary, with the
   * result rounded to sd + 1 significant digits, and returns true if that is the exact value. It is
   * used by `P.pow` and `P.log`, whose results, unlike those of the other functions, can be exact.
   * As the error is less than one unit in the 5th digit after sd, rounding to sd + 1 digits gives the
   * exact value if it has at most sd + 1 significant digits, including if it is on a rounding boundary,
   * which has at most p + 1. Without the test, an exact value on a rounding boundary would make the
   * check below repeat forever.
   *
   * Calculate the result to sd = p + n significant digits plus guard digits, starting with n = 0, and
   * check the digits after p in windows of five, up to the 5th digit after sd at most.
   * If n = 0, there is only one window, which is checked as in `trig`. See `trig` for why that is
   * sufficient. If n > 0, the calculated value can only be on the wrong side of a rounding boundary if
   * the digits after p + 1 are all zeros or all nines, so if a window is neither, the result is
   * correctly rounded, whatever the rounding mode.
   * Each window is only checked once. A more accurate result may turn its zeros into nines, or the
   * reverse, but it is then still a run of one or the other.
   *
   * The error must be less than one unit in the 5th digit after sd. That
   * requires 3k + 7m + 75 < 10^(wp-sd-6), from the error bounds in
   * `arccotangent` and `arcoth`, or 18.6k + 12.4 < 10^(wp-sd-6), from those in `hyperbolicCosine`,
   * `hyperbolicSine` and `hyperbolicTangent`. wp - sd - 6 is 2 plus the number of digits of sd, so the
   * right side is more than 100 * sd, and it is at least 1000. As k < 104 and m < 1.31wp + 2 in the
   * first case, and k <= 39 in the second, that is true for any sd. For `P.pow` and `P.log`, see the
   * error bounds there.
   *
   * This ends, as the arccosine, arcsine and arctangent of these decimal numbers are transcendental
   * (Lindemann-Weierstrass), so they are never on a rounding boundary. So is pi - a, where a is the
   * arctangent of abs(y/x), as its tangent, -abs(y/x), is algebraic, and so are acosh(x), asinh(x) and
   * atanh(x), as e to the power of each is algebraic, and cosh(x), sinh(x) and tanh(x), as each is
   * algebraic in e^x. The precision of pi is not relevant, as pi is only used by `arctangent2` when its
   * precision is sufficient. For `P.pow` and `P.log`, see `isExactPower`.
   */
  function correctlyRound(Ctor, x, fn, s, y, isExact) {
    var r, sd, t,
      isInexact = true,
      n = 0,
      p = Ctor.precision,
      i = p,
      rm = Ctor.rounding;

    for (;;) {
      sd = p + n;
      r = fn(x, sd + 8 + (sd + '').length, y, sd);

      // Check the digits after p in windows of five, each starting straight after the last. After the
      // first window only a run of zeros or nines matters, so pass 1 as the rounding mode.
      while (i <= sd && checkRoundingDigits(r.d, i, i > p ? 1 : rm)) i += 5;
      if (i <= sd) break;

      if (isExact) {
        t = roundTo(toF(r), sd + 1, 4);

        if (isExact(t)) {
          r = t;
          isInexact = false;
          break;
        }
      }

      // Usually a few more digits are enough. If not, the argument is close to one that has a short
      // result, and the run of zeros or nines is not usually longer than the number of digits of x and y.
      n += n ? getPrecision(x.d) + (y ? getPrecision(y.d) : 0) + 10 : 10;
    }

    // Set the sign before rounding.
    r.s = s;

    return new Ctor(roundTo(r, p, rm, isInexact));
  }


  /*
   * cos(x) = 1 - x^2/2! + x^4/4! - ...
   * |x| < pi/2
   *
   * Error bound, for use by `trig`, where p is its value on entry:
   * The absolute error is less than (1.8 * 1.6^k + 28 * 10^-k) * 10^-p, which is at most
   * 3321 * 10^-p as k <= 16.
   * The scale factor 1/4^k is exact, and the scaling and the Taylor series contribute less than
   * 28 * 10^-k * 10^-p to the final error, as |x| < pi/2.
   * Each reverse step f(c) = 8(c^4 - c^2) + 1 multiplies the existing error by up to
   * f'(c) = 32c^3 - 16c <= 16, and adds truncation errors totalling less than 26 * 10^-(p+k), as each
   * truncated value is less than 1 in magnitude and is used with a factor of at most 8.
   * Over k steps that totals less than 26/15 * 16^k * 10^-(p+k).
   */
  function cosine(x, p) {
    var i, k, len, x2, y;

    if (!x.d[0]) return x;

    // Argument reduction: cos(4x) = 8*(cos^4(x) - cos^2(x)) + 1
    // i.e. cos(x) = 8*(cos^4(x/4) - cos^2(x/4)) + 1

    // Estimate the optimum number of times to use the argument reduction.
    len = x.d.length;
    if (len < 32) {
      k = Math.ceil(len / 3);
      y = 1 / tinyPow(4, k);
    } else {
      k = 16;
      y = '2.3283064365386962890625e-10';
    }

    p += k;

    x = taylorSeries(1, times(x, y, p, 1), ONE, p);

    // Reverse argument reduction
    for (i = k; i--;) {
      x2 = times(x, x, p, 1);
      x = minus(times(x2, x2, p, 1), x2, p, 1);
      x = plus(times(x, 8, p, 1), 1, p, 1);
    }

    return x;
  }


  /*
   * Return an F whose value is x / y rounded to `p` significant digits, or if `dp` is truthy to `p`
   * decimal places, using rounding mode `rm`. `x` and `y` are Decimals or Fs, and are not changed.
   * If `base` is given, perform the division in that base, without rounding, and set `inexact`.
   */
  var divide = (function () {

    // Assumes non-zero x and k, and hence non-zero result.
    function multiplyInteger(x, k, base) {
      var temp,
        carry = 0,
        i = x.length;

      for (x = x.slice(); i--;) {
        temp = x[i] * k + carry;
        x[i] = temp % base | 0;
        carry = temp / base | 0;
      }

      if (carry) x.unshift(carry);

      return x;
    }

    function compare(a, b, aL, bL) {
      var i, r;

      if (aL != bL) {
        r = aL > bL ? 1 : -1;
      } else {
        for (i = r = 0; i < aL; i++) {
          if (a[i] != b[i]) {
            r = a[i] > b[i] ? 1 : -1;
            break;
          }
        }
      }

      return r;
    }

    function subtract(a, b, aL, base) {
      var i = 0;

      // Subtract b from a.
      for (; aL--;) {
        a[aL] -= i;
        i = a[aL] < b[aL] ? 1 : 0;
        a[aL] = i * base + a[aL] - b[aL];
      }

      // Remove leading zeros.
      for (; !a[0] && a.length > 1;) a.shift();
    }

    return function (x, y, p, rm, dp, base) {
      var cmp, e, i, k, logBase, more, prod, prodL, q, qd, rem, remL, rem0, sd, t, xi, xL, yd0,
        yL, yz,
        sign = x.s == y.s ? 1 : -1,
        xd = x.d,
        yd = y.d;

      // Either NaN, Infinity or 0?
      if (!xd || !xd[0] || !yd || !yd[0]) {

        // Return NaN if either NaN, or both Infinity or 0.
        return !x.s || !y.s || (xd ? yd && xd[0] == yd[0] : !yd) ? new F(NaN, NaN, null)

          // Return ±0 if x is 0 or y is ±Infinity, or return ±Infinity as y is 0.
          : xd && xd[0] == 0 || !yd ? new F(sign, 0, [0]) : new F(sign, NaN, null);
      }

      if (base) {
        logBase = 1;
        e = x.e - y.e;
      } else {
        base = BASE;
        logBase = LOG_BASE;
        e = mathfloor(x.e / logBase) - mathfloor(y.e / logBase);
      }

      yL = yd.length;
      xL = xd.length;
      q = new F(sign, 0, qd = []);

      // Result exponent may be one less than e.
      // The digit array of a Decimal from toStringBinary may have trailing zeros.
      for (i = 0; yd[i] == (xd[i] || 0); i++);

      if (yd[i] > (xd[i] || 0)) e--;

      sd = dp ? p + (x.e - y.e) + 1 : p;

      if (sd < 0) {
        qd.push(1);
        more = true;
      } else {

        // Convert precision in number of base 10 digits to base 1e7 digits.
        sd = sd / logBase + 2 | 0;
        i = 0;

        // divisor < 1e7
        if (yL == 1) {
          k = 0;
          yd = yd[0];
          sd++;

          // k is the carry.
          for (; (i < xL || k) && sd--; i++) {
            t = k * base + (xd[i] || 0);
            qd[i] = t / yd | 0;
            k = t % yd | 0;
          }

          more = k || i < xL;

        // divisor >= 1e7
        } else {

          // Normalise xd and yd so highest order digit of yd is >= base/2
          k = base / (yd[0] + 1) | 0;

          if (k > 1) {
            yd = multiplyInteger(yd, k, base);
            xd = multiplyInteger(xd, k, base);
            yL = yd.length;
            xL = xd.length;
          }

          xi = yL;
          rem = xd.slice(0, yL);
          remL = rem.length;

          // Add zeros to make remainder as long as divisor.
          for (; remL < yL;) rem[remL++] = 0;

          yz = yd.slice();
          yz.unshift(0);
          yd0 = yd[0];

          if (yd[1] >= base / 2) ++yd0;

          do {
            k = 0;

            // Compare divisor and remainder.
            cmp = compare(yd, rem, yL, remL);

            // If divisor < remainder.
            if (cmp < 0) {

              // Calculate trial digit, k.
              rem0 = rem[0];
              if (yL != remL) rem0 = rem0 * base + (rem[1] || 0);

              // k will be how many times the divisor goes into the current remainder.
              k = rem0 / yd0 | 0;

              //  Algorithm:
              //  1. product = divisor * trial digit (k)
              //  2. if product > remainder: product -= divisor, k--
              //  3. remainder -= product
              //  4. if product was < remainder at 2:
              //    5. compare new remainder and divisor
              //    6. If remainder > divisor: remainder -= divisor, k++

              if (k > 1) {
                if (k >= base) k = base - 1;

                // product = divisor * trial digit.
                prod = multiplyInteger(yd, k, base);
                prodL = prod.length;
                remL = rem.length;

                // Compare product and remainder.
                cmp = compare(prod, rem, prodL, remL);

                // product > remainder.
                if (cmp == 1) {
                  k--;

                  // Subtract divisor from product.
                  subtract(prod, yL < prodL ? yz : yd, prodL, base);
                }
              } else {

                // cmp is -1.
                // If k is 0, there is no need to compare yd and rem again below, so change cmp to 1
                // to avoid it. If k is 1 there is a need to compare yd and rem again below.
                if (k == 0) cmp = k = 1;
                prod = yd.slice();
              }

              prodL = prod.length;
              if (prodL < remL) prod.unshift(0);

              // Subtract product from remainder.
              subtract(rem, prod, remL, base);

              // If product was < previous remainder.
              if (cmp == -1) {
                remL = rem.length;

                // Compare divisor and new remainder.
                cmp = compare(yd, rem, yL, remL);

                // If divisor < new remainder, subtract divisor from remainder.
                if (cmp < 1) {
                  k++;

                  // Subtract divisor from remainder.
                  subtract(rem, yL < remL ? yz : yd, remL, base);
                }
              }

              remL = rem.length;
            } else if (cmp === 0) {
              k++;
              rem = [0];
            }    // if cmp === 1, k will be 0

            // Add the next digit, k, to the result array.
            qd[i++] = k;

            // Update the remainder.
            if (cmp && rem[0]) {
              rem[remL++] = xd[xi] || 0;
            } else {
              rem = [xd[xi]];
              remL = 1;
            }

          } while ((xi++ < xL || rem[0] !== void 0) && sd--);

          more = rem[0] !== void 0;
        }

        // Leading zero?
        if (!qd[0]) qd.shift();
      }

      // logBase is 1 when divide is being used for base conversion.
      if (logBase == 1) {
        q.e = e;
        inexact = more;
      } else {

        // To calculate q.e, first get the number of digits of qd[0].
        for (i = 1, k = qd[0]; k >= 10; k /= 10) i++;
        q.e = i + e * logBase - 1;

        roundTo(q, dp ? p + q.e + 1 : p, rm, more);
      }

      return q;
    };
  })();


  /*
   * Return [c, u, v], where `c` is a string of the digits of a positive integer not divisible by 2
   * or 5, and `u` and `v` are integers of type number, such that the finite, non-zero `x` is
   * +-c * 2^u * 5^v.
   *
   * Read as an integer, the digits of x without trailing zeros, D, give x = D * 10^(e + 1 - len(D)).
   * As D does not end in zero, it has no factors of 2 if it ends in 5, and no factors of 5 if it
   * ends in an even digit. Whether 2^m or 5^m divides D, for m <= 15, depends only on its last 15
   * digits, as 10^15 is a multiple of both. So count up to 15 of the factors in the last 15 digits,
   * as a number, remove them by multiplying by 5^m or 2^m and by 10^-m, which is exact, and repeat if
   * there were 15. The last word of the integer D holds its units digit.
   */
  function factorTwosAndFives(x) {
    var d, f, k, m, n,
      str = digitsToString(x.d),
      u = x.e + 1 - str.length,
      v = u;

    n = str.charAt(str.length - 1);
    if (n == 5 || n % 2 == 0) {
      f = n == 5 ? 5 : 2;
      x = toF(str);

      do {
        d = x.d;
        k = d.length;
        n = d[k - 1] + (k > 1 ? d[k - 2] * BASE : 0) + (k > 2 ? d[k - 3] % 10 * BASE * BASE : 0);
        for (m = 0; m < 15 && n % f == 0; m++) n /= f;
        x = times(x, mathpow(10 / f, m) + 'e-' + m);
        if (f == 2) u += m;
        else v += m;
      } while (m == 15);

      str = digitsToString(x.d);
    }

    return [str, u, v];
  }


  /*
   * Round `x`, a new Decimal, as `roundTo` does if `sd` is given, then check for over/under-flow, and
   * return it.
   */
  function finalise(x, sd, rm, isTruncated) {
    var Ctor = x.constructor;

    if (sd != null) roundTo(x, sd, rm, isTruncated);

    // Overflow?
    if (x.e > Ctor.maxE) {

      // Infinity.
      x.d = null;
      x.e = NaN;

    // Underflow?
    } else if (x.e < Ctor.minE) {

      // Zero.
      x.e = 0;
      x.d = [0];
      // Ctor.underflow = true;
    } // else Ctor.underflow = false;

    return x;
  }


  // Unsigned. Exponential notation, with trailing zeros to `sd` significant digits if specified.
  function toStringExponential(x, sd) {
    var k, len, str;

    if (!x.d) return nonFiniteToString(x);

    str = digitsToString(x.d);
    len = str.length;

    if ((k = sd - len) > 0) {
      str = str.charAt(0) + '.' + str.slice(1) + getZeroString(k);
    } else if (len > 1) {
      str = str.charAt(0) + '.' + str.slice(1);
    }

    return str + (x.e < 0 ? 'e' : 'e+') + x.e;
  }


  // Unsigned. Fixed-point notation, with trailing zeros to `sd` significant digits if specified.
  function toStringFixed(x, sd) {
    var k, len, str,
      e = x.e;

    if (!x.d) return nonFiniteToString(x);

    str = digitsToString(x.d);
    len = str.length;

    if (e < 0) {
      str = '0.' + getZeroString(-e - 1) + str;
      if ((k = sd - len) > 0) str += getZeroString(k);
    } else if (e >= len) {
      str += getZeroString(e + 1 - len);
      if ((k = sd - e - 1) > 0) str = str + '.' + getZeroString(k);
    } else {
      if ((k = e + 1) < len) str = str.slice(0, k) + '.' + str.slice(k);
      if ((k = sd - len) > 0) {
        if (e + 1 === len) str += '.';
        str += getZeroString(k);
      }
    }

    return str;
  }


  // Return pi * k with the sign s, rounded to `precision` using rounding mode `rounding`.
  // k is 0.25, 0.5, 0.75 or 1.
  function getAngle(Ctor, k, s) {
    var r,
      p = Ctor.precision;

    if ((k == 1 ? p : p + 4) > PI_PRECISION) throw Error(precisionLimitExceeded);

    // Multiply exactly, so that the result is only rounded once, after its sign has been set.
    r = times(PI, k);
    r.s = s;

    return new Ctor(roundTo(r, p, Ctor.rounding, true));
  }


  // Calculate the base 10 exponent from the base 1e7 exponent.
  function getBase10Exponent(digits, e) {
    var w = digits[0];

    // Add the number of digits of the first word of the digits array.
    for ( e *= LOG_BASE; w >= 10; w /= 10) e++;
    return e;
  }


  // Return ln(10) truncated to `sd` significant digits.
  // `LN10` is empty until it is first needed. If it has too few digits, replace it with one that has half
  // as many again as are needed, so that it is not often recalculated if the precision keeps increasing.
  // Its last two words are not used, as they may be inaccurate (see `calculateLn10`).
  // Copy only the words of `LN10` needed for the sd digits and the rounding digit (its first word,
  // the units, is one digit).
  function getLn10(sd) {
    if (sd > (LN10.length - 3) * LOG_BASE) LN10 = calculateLn10(sd * 1.5);
    return roundTo(new F(1, 0, LN10.slice(0, Math.ceil(sd / LOG_BASE) + 1)), sd, 1, true);
  }


  // Return the number of extra digits to use when `trig` needs to recalculate a result as its rounding
  // digits are all zeros or nines, etc.
  // Such a run of digits occurs when `x` is close to an argument that has a short result, e.g.
  // sin(pi/6) = 0.5, and it is not usually longer than the number of digits of `x`.
  // `sd` is the working precision set by `toLessThanHalfPi` for the last calculation. The number is
  // limited so that the recalculation does not exceed the precision of pi.
  function getExtraDigits(x, sd) {
    return Math.min(getPrecision(x.d) + 10, PI_PRECISION - Math.max(x.e, 0) - sd);
  }


  // Return pi rounded to `sd` significant digits using rounding mode `rm`, or throw if `sd` exceeds
  // its precision. As in `getLn10`, copy only the words of `PI` that are needed.
  function getPi(sd, rm) {
    if (sd > PI_PRECISION) throw Error(precisionLimitExceeded);
    return roundTo(new F(1, 0, PI.d.slice(0, Math.ceil(sd / LOG_BASE) + 1)), sd, rm, true);
  }


  function getPrecision(digits) {
    var w = digits.length - 1,
      len = w * LOG_BASE + 1;

    w = digits[w];

    // If non-zero...
    if (w) {

      // Subtract the number of trailing zeros of the last word.
      for (; w % 10 == 0; w /= 10) len--;

      // Add the number of digits of the first word.
      for (w = digits[0]; w >= 10; w /= 10) len++;
    }

    return len;
  }


  function getZeroString(k) {
    var z = '';
    for (; k > 0; k--) z += '0';
    return z;
  }


  // Return cosh(x), where x is non-zero, not tiny and abs(x) is at most the bound in `P.cosh`. For use
  // by `correctlyRound`.
  // cosh(x) = 1 + 2s^2    where s = sinh(x/2)
  // x/2 is exact. The relative error of cosh(x) is less than twice that of s plus 3 units of 10^(1-p),
  // as all the values are positive and the condition number 4s^2/(1 + 2s^2) is less than 2. So it is
  // less than (18.6k + 12.4) * 10^(1-p), from the error bound in `hyperbolicSine`.
  function hyperbolicCosine(x, p) {
    var s = hyperbolicSine(times(x, 0.5), p);
    return plus(times(times(s, s, p, 1), 2, p, 1), 1, p, 1);
  }


  /*
   * Return sinh(abs(x)), where x is non-zero and abs(x) is at most the bound in `P.sinh`. For use by
   * `correctlyRound`, `hyperbolicCosine` and `hyperbolicTangent`.
   * Calculated using W = p + max(0, x.e + 1) significant digits. As abs(x) is less than
   * (maxE + 4) * ln(10) + 6, sinh(x) and cosh(x) are less than 10^(maxE + 7), so exponent arithmetic is
   * exact, as EXP_LIMIT + 6 is far below 2^53.
   *
   * sinh(x) = x + x^3/3! + x^5/5! + x^7/7! + ...
   * sinh(5a) = sinh(a)(5 + sinh^2(a)(20 + 16sinh^2(a)))
   *
   * x is truncated to W digits, and divided exactly by 5^k. k is at least log5(x) - 1, so the reduced
   * argument a is at most about 5.
   *
   * Error bound, for use by `correctlyRound`, where p is its value on entry:
   * The relative error is less than (9.3k + 4.7) * 10^(1-p), and less than (7k + 3.5) * 10^(1-p)
   * after it is divided by cosh^2(x), as in `hyperbolicTangent`.
   * In units of 10^(1-W): truncating x adds 1. The Taylor series adds less than 2.5, as its terms are
   * all positive, the term in a^(2j+1) is truncated j times, and the mean of j weighted by the terms
   * is (a/tanh(a) - 1)/2 < 2. Each reverse step adds at most 7, as all its values are positive.
   * A reverse step multiplies the relative error by 5tanh(a)/tanh(5a), and the last j steps together
   * by 5^j * tanh(x/5^j)/tanh(x), which is less than x/tanh(x), the condition number of sinh. So the
   * relative error is less than (7k + 3.5) * x/tanh(x) * 10^(1-W).
   * If x < 1, then W = p and x/tanh(x) < 1.32, and otherwise x/tanh(x) < x + 1 < 1.1 * 10^(W-p).
   * x/(tanh(x)cosh^2(x)) = 2x/sinh(2x) < 1. Products of errors are negligible, as 10^(1-p) <= 10^-9.
   * k <= 39, as the estimate is at most 16, and x < 2.1e16 < 5^24.
   */
  function hyperbolicSine(x, p) {
    var k, x2;

    p += Math.max(0, x.e + 1);
    x = roundTo(toPositive(x), p, 1);

    // Estimate the optimum number of times to use the argument reduction, as in `sine`, and if x > 5
    // add ceil(log5(x)) - 1, to reduce it to at most about 5, above which the Taylor series is slower.
    k = x.d.length < 3 ? 0 : Math.min(16, 1.4 * Math.sqrt(x.d.length)) | 0;
    if (x.e >= 0) k += Math.max(0, Math.ceil(Math.log(toNumber(x)) / Math.log(5)) - 1);

    // x/5^k = x * 2^k * 10^-k, which is exact, as 2^k <= 2^39.
    if (k) x = times(times(x, mathpow(2, k)), '1e-' + k);

    x = taylorSeries(2, x, x, p, true);

    // Reverse argument reduction.
    for (; k--;) {
      x2 = times(x, x, p, 1);
      x = times(x, plus(times(x2, plus(times(x2, 16, p, 1), 20, p, 1), p, 1), 5, p, 1), p, 1);
    }

    return x;
  }


  // Return tanh(abs(x)), where x is non-zero, not tiny, and abs(x) is at most the bound in `P.tanh`.
  // For use by `correctlyRound`.
  // tanh(x) = s/sqrt(1 + s^2)    where s = sinh(x)
  // As tanh(x) has a condition number of 1/(1 + s^2) = 1/cosh^2(x) with respect to s, its relative error
  // is less than that of s divided by cosh^2(x), plus 3 units of 10^(1-p) for the square, the square root
  // and the division. So it is less than (7k + 6.5) * 10^(1-p), from the error bound in
  // `hyperbolicSine`.
  function hyperbolicTangent(x, p) {
    var s = hyperbolicSine(x, p);
    return divide(s, root(plus(times(s, s, p, 1), 1, p, 1), 2, p, 1), p, 1);
  }


  /*
   * Return a new F whose value is the value of `x` to the power `n`, where `n` is a
   * non-negative integer of type number, calculated to at least `p` significant digits plus 21
   * guard digits. Set `intPowTruncated` to true if any value was truncated, otherwise to false,
   * in which case the result is exact.
   *
   * Implements 'exponentiation by squaring'. Called by `pow`, `parseNonDecimal`, `rootn` and
   * `isIntPow`.
   *
   * Error bound, for use by `pow`:
   * Each value is truncated to k = ceil(p/7 + 4) words, which is at least 7(k - 1) + 1 >= p + 22
   * digits, so with a relative error less than t = 10^-(p+21). Squaring doubles the relative
   * error, so x^(2^j) has a relative error less than (2^j - 1)t, and multiplying it into r adds
   * less than t, so the relative error of the result is less than n*t (products of errors are
   * negligible). As n <= 2^53 < 10^16, that is less than 10^-(p+5), i.e. less than one unit in
   * the 5th digit after the first p digits.
   */
  function intPow(x, n, p) {
    var r = ONE,

      // Max n of 9007199254740991 takes 53 loop iterations.
      k = Math.ceil(p / LOG_BASE + 4);

    intPowTruncated = false;

    for (;;) {
      if (n % 2) {
        r = times(r, x);
        if (truncate(r.d, k)) intPowTruncated = true;
      }

      n = mathfloor(n / 2);
      if (n === 0) {

        // To ensure correct rounding when r.d is truncated, increment the last word if it is zero.
        n = r.d.length - 1;
        if (intPowTruncated && r.d[n] === 0) ++r.d[n];
        break;
      }

      // A truncated x makes r inexact even if r is never truncated, e.g. if n is a power of 2.
      x = times(x, x);
      if (truncate(x.d, k)) intPowTruncated = true;
    }

    return r;
  }


  /*
   * Return true if `a`^`y` is exactly `t`, otherwise return false, where `a` and `t` are finite,
   * positive Decimals, `a` is not 1, and `y` is a finite, non-zero Decimal.
   *
   * Called by `pow` and `log` when a result may be at or near a rounding boundary: by `pow` with `t`
   * a candidate result, and by `log` with `y` a candidate result and `t` its argument. See
   * `correctlyRound`.
   *
   * Write a and t as c * 2^u * 5^v, with c an integer not divisible by 2 or 5, and y = n/q in lowest
   * terms, so q = 2^i * 5^j. Then a^y = t if and only if q*u_t = n*u_a, q*v_t = n*v_a and
   * c_t^q = c_a^n. As gcd(n, q) = 1, the first two require q to divide u_a and v_a, so q is less than
   * 2^53 (a is not 1), and then u_t = n*(u_a/q) and v_t = n*(v_a/q). If c_a is 1, the third requires
   * c_t to be 1. Otherwise, as the prime factors of c_a are at least 3, it requires n > 0,
   * q <= log3(c_a), q*log10(c_t) = n*log10(c_a), and c_a = s^q and c_t = s^n for some integer s.
   *
   * n and q are computed as numbers: q exactly when less than 2^53, and n exactly when less than 2^53
   * in magnitude, otherwise as a larger number or as Infinity. As abs(u_t) and abs(v_t) are less than
   * 2^53, a product with n in it that is not exact cannot equal them.
   */
  function isExactPower(a, y, t) {
    var la, lt, n, q, s, w;

    w = factorTwosAndFives(y);
    n = y.s * w[0] * mathpow(2, Math.max(0, w[1])) * mathpow(5, Math.max(0, w[2]));
    q = mathpow(2, Math.max(0, -w[1])) * mathpow(5, Math.max(0, -w[2]));
    a = factorTwosAndFives(a);
    la = a[0].length;

    // log10(3) > 0.477.
    if (q < MAX_SAFE_INTEGER && a[1] % q == 0 && a[2] % q == 0 &&
      (a[0] == '1' || n > 0 && q * 0.477 < la)) {
      t = factorTwosAndFives(t);
      lt = t[0].length;
      w = a[1] / q;

      if ((w ? n * w === t[1] : !t[1]) && ((w = a[2] / q) ? n * w === t[2] : !t[2])) {
        if (a[0] == '1') {
          return t[0] == '1';

        // 10^(la - 1) <= c_a < 10^la and 10^(lt - 1) <= c_t < 10^lt, so a q*log10(c_t) equal to
        // n*log10(c_a) requires these. If la is 1, c_a is at least 3. They also bound n.
        } else if (q * (lt - 1) < n * la && n * Math.max(la - 1, 0.477) < q * lt) {
          if (q == 1) {
            s = toF(a[0]);
          } else {

            // s is c_a^(1/q) rounded to an integer, which has at most la/q + 1 digits, so 3 more
            // digits are ample. It is only a candidate, so how it is rounded does not matter.
            s = root(toF(a[0]), q, Math.ceil(la / q) + 3, 4);
            roundTo(s, s.e + 1, 4);
            if (!isIntPow(s, q, a[0])) return false;
          }

          return isIntPow(s, n, t[0]);
        }
      }
    }

    return false;
  }


  // Return true if the positive integer `x` to the power `n`, a positive integer of type
  // number, is the integer whose digits are the string `str`, which does not end in zero, otherwise
  // return false. If x^n is truncated, it has more digits than `str`.
  function isIntPow(x, n, str) {
    var r = intPow(x, n, str.length);
    return !intPowTruncated && r.e + 1 == str.length && digitsToString(r.d) == str;
  }


  function isOdd(n) {
    // The units word may be an implicit zero.
    return n.d[mathfloor(n.e / LOG_BASE)] & 1;
  }


  /*
   * Return the values to iterate: the sole argument if it is an array, otherwise the arguments
   * themselves.
   *
   * args {Array|Object} The arguments of a variadic method.
   *
   */
  function argumentList(args) {
    return args.length == 1 &&
      isArray(args[0]) ? args[0] : args;
  }


  /*
   * Handle `max` (`n` is -1) and `min` (`n` is 1).
   */
  function maxOrMin(Ctor, args, n) {
    var i, k, len, x, y;

    args = argumentList(args);
    len = args.length;

    // The maximum of no values is -Infinity and the minimum of no values
    // is Infinity, same as Math.max and Math.min.
    if (!len) return new Ctor(n * Infinity);

    x = new Ctor(args[0]);

    for (i = 1; i < len; i++) {
      y = new Ctor(args[i]);

      // NaN? Convert the remaining arguments also, but compare no further.
      if (!y.s) {
        x = y;
      } else if (x.s) {
        k = x.cmp(y);

        if (k === n || k === 0 && x.s === n) {
          x = y;
        }
      }
    }

    return x;
  }


  /*
   * Return a new F whose value is the natural exponential of `x`, correctly rounded to `p`
   * significant digits using rounding mode `rm`. If `rm` is omitted, return it unrounded, with `p`
   * significant digits plus guard digits. `x` is finite and non-zero, and its exponent is at most 17.
   *
   * Taylor/Maclaurin series.
   *
   * exp(x) = x^0/0! + x^1/1! + x^2/2! + x^3/3! + ...
   *
   * Argument reduction:
   *   Repeat x = x / 32, k += 5, until |x| < 0.1
   *   exp(x) = exp(x / 2^k)^(2^k)
   *
   * Previously, the argument was initially reduced by
   * exp(x) = exp(r) * 10^k  where r = x - k * ln10, k = floor(x / ln10)
   * to first put r in the range [0, ln10], before dividing by 32 until |x| < 0.1, but this was
   * found to be slower than just dividing repeatedly by 32 as above.
   *
   * Max integer argument: exp('20723265836946413') = 6.3e+9000000000000000
   * Min integer argument: exp('-20723265836946411') = 1.2e-9000000000000000
   * (Math object integer min/max: Math.exp(709) = 8.2e+307, Math.exp(-745) = 5e-324)
   *
   *  exp(x) is non-terminating for any finite, non-zero x.
   *
   * Error bound, for use by `pow`, when `rm` is omitted:
   * The relative error is less than 1.07 * 10^-(p+4), and the error is less than 1.12 units in the
   * 5th digit after the first p digits (u5).
   * The reduction and the additions are exact, and other values are truncated to W = p + g digits,
   * where g = floor(0.602k + 5), each with a relative error less than u = 10^(1-W).
   * If k = 0, abs(x) < 0.1, so S = exp(x) is in (0.905, 1.106). The truncation of the terms adds less
   * than 0.12 * 10^-W. The discarded term is less than one unit in the Wth digit of the sum, which is
   * 10^(1-W) if S >= 1 and 10^-W if S < 1, and the rest of the tail is less than 0.035 times it if
   * x > 0, and of the opposite sign if x < 0. (The first term is not discarded, as `pow` sends a tiny
   * x to `1 + r` instead.) As W = p + 5, the error is less than 1.05 u5 if S >= 1, where the first
   * digit is in the units place, and less than 1.12 u5 if S < 1, where it is in the tenths place.
   * If k > 0, each of the k squarings doubles the relative error and adds less than u, so the
   * relative error is less than 2.05 * 2^k * u, which, as k >= 5, is less than 0.066 * 10^-(p+4),
   * i.e. less than 0.66 u5.
   *
   */
  function naturalExponential(x, p, rm) {
    var denominator, guard, pow, sum, t, wp,
      rep = 0,
      i = 0,
      k = 0;

    t = toF(0.03125);

    // while abs(x) >= 0.1
    while (x.e > -2) {

      // x = x / 2^5
      x = times(x, t);
      k += 5;
    }

    // Use 2 * log10(2^k) + 5 (empirically derived) to estimate the increase in precision
    // necessary to ensure the first 4 rounding digits are correct.
    guard = Math.log(mathpow(2, k)) * LOG10_E * 2 + 5 | 0;
    wp = p + guard;
    denominator = pow = sum = ONE;

    for (;;) {
      pow = times(pow, x, wp, 1);
      denominator = times(denominator, ++i);
      t = plus(sum, divide(pow, denominator, wp, 1), wp);

      if (digitsToString(t.d).slice(0, wp) === digitsToString(sum.d).slice(0, wp)) {
        for (i = k; i--;) sum = times(sum, sum, wp, 1);

        if (rm === void 0) return sum;

        // Check to see if the first 4 rounding digits are [49]999, or, after a repeat, whether the
        // rounding digits are still a run of nines or zeros.
        // If so, repeat the summation with a higher precision, otherwise
        // e.g. with precision: 18, rounding: 1
        // exp(18.404272462595034083567793919843761) = 98372560.1229999999 (should be 98372560.123)
        // As x is not zero the result is non-terminating, so it is never exactly at a rounding
        // boundary and the repeats will end.
        // `wp - guard` is the index of the first rounding digit.
        if (!checkRoundingDigits(sum.d, wp - guard, rm, rep)) return roundTo(sum, p, rm, true);

        wp += 10;
        denominator = pow = t = ONE;
        i = 0;
        rep++;
      }

      sum = t;
    }
  }


  /*
   * Return a new F whose value is the natural logarithm of `x`, correctly rounded to `p` significant
   * digits using rounding mode `rm`. If `rm` is omitted, return it unrounded, with `p` significant
   * digits plus guard digits. `x` is finite, positive and not 1.
   *
   *  ln(n) (n != 1) is non-terminating.
   *
   * Error bound, for use by `pow` and `log`, when `rm` is omitted:
   * The result has W = p + 10 significant digits, and a relative error less than 3.2 * 10^(1-W),
   * which `pow` and `log` round up to 5 * 10^(1-W).
   * Multiplication and addition are exact, so the argument reduction
   * y^n = x * 10^e, where n <= 6 and x is in [0.7, 1.4), is exact. Other values are truncated to W
   * digits, each with a relative error less than u = 10^(1-W).
   * - z = (x - 1)/(x + 1), where abs(z) < 0.18, has a relative error less than u, which gives the sum
   *   of the series, atanh(z) = z + z^3/3 + z^5/5 + ..., a relative error less than 1.03u.
   * - The ith term after the first has a relative error less than (2i + 1)u from truncation, and is
   *   less than z^(2i)/(2i + 1) of the sum, so these errors add less than 0.04u.
   * - The discarded term is less than one unit in the Wth digit of the sum, so less than u of the sum,
   *   and the rest of the tail is less than 0.034 times it, which adds less than 1.04u.
   *   So 2 * atanh(z) = ln(x) has a relative error less than 2.11u.
   * - If e is not 0, adding e * ln(10), with ln(10) truncated to W + 2 digits, does not increase that,
   *   as abs(e * ln(10)) >= 2.30 and abs(ln(x)) < 0.36.
   * - The division by n adds less than u.
   *
   */
  function naturalLogarithm(y, p, rm) {
    var c, c0, denominator, e, numerator, sum, t, x1, x2,
      rep = 0,
      n = 1,
      guard = 10,
      wp = p + guard,
      x = y;

    c = digitsToString(x.d);
    c0 = c.charAt(0);

    if (Math.abs(e = x.e) < 1.5e15) {

      // Argument reduction.
      // The series converges faster the closer the argument is to 1, so using
      // ln(a^b) = b * ln(a),   ln(a) = ln(a^b) / b
      // multiply the argument by itself until the leading digits of the significand are 7, 8, 9,
      // 10, 11, 12 or 13, recording the number of multiplications so the sum of the series can
      // later be divided by this number, then separate out the power of 10 using
      // ln(a*10^b) = ln(a) + b*ln(10).

      // max n is 21 (gives 0.9, 1.0 or 1.1) (9e15 / 21 = 4.2e14).
      //while (c0 < 9 && c0 != 1 || c0 == 1 && c.charAt(1) > 1) {
      // max n is 6 (gives 0.7 - 1.3)
      while (c0 < 7 && c0 != 1 || c0 == 1 && c.charAt(1) > 3) {
        x = times(x, y);
        c = digitsToString(x.d);
        c0 = c.charAt(0);
        n++;
      }

      e = x.e;

      if (c0 > 1) {
        x = toF('0.' + c);
        e++;
      } else {
        x = toF(c0 + '.' + c.slice(1));
      }
    } else {

      // The exponents in the argument reduction above may be too large to be exact if the argument y is a
      // massive number with exponent >= 1500000000000000 (9e15 / 6 = 1.5e15), so instead recall this
      // function using ln(x*10^e) = ln(x) + e*ln(10).
      // Repeat with a higher precision if the rounding digits are a run of nines or zeros, etc., as below.
      for (;; wp += guard, rep = 1) {
        t = times(getLn10(wp + 2), e);
        if (c != 1) t = plus(naturalLogarithm(toF(c0 + '.' + c.slice(1)), wp - guard), t, wp);
        if (rm === void 0) return t;
        if (!checkRoundingDigits(t.d, wp - guard, rm, rep)) return roundTo(t, p, rm, true);
      }
    }

    // x1 is x reduced to a value near 1.
    x1 = x;

    // Taylor series.
    // ln(y) = ln((1 + x)/(1 - x)) = 2(x + x^3/3 + x^5/5 + x^7/7 + ...)
    // where x = (y - 1)/(y + 1)    (|x| < 1)
    sum = numerator = x = divide(minus(x, 1, wp), plus(x, 1, wp), wp, 1);
    x2 = times(x, x, wp, 1);
    denominator = 3;

    for (;;) {
      numerator = times(numerator, x2, wp, 1);
      t = plus(sum, divide(numerator, toF(denominator), wp, 1), wp);

      if (digitsToString(t.d).slice(0, wp) === digitsToString(sum.d).slice(0, wp)) {
        sum = times(sum, 2);

        // Reverse the argument reduction. Check that e is not 0 because, besides preventing an
        // unnecessary calculation, -0 + 0 = +0 and to ensure correct rounding -0 needs to stay -0.
        if (e !== 0) sum = plus(sum, times(getLn10(wp + 2), e), wp);
        sum = divide(sum, toF(n), wp, 1);

        if (rm === void 0) return sum;

        // Is rm > 3 and the first 4 rounding digits 4999, or rm < 4 (or the summation has
        // been repeated previously) and the first 4 rounding digits 9999?
        // If so, restart the summation with a higher precision, otherwise
        // e.g. with precision: 12, rounding: 1
        // ln(135520028.6126091714265381533) = 18.7246299999 when it should be 18.72463.
        // `wp - guard` is the index of the first rounding digit.
        if (!checkRoundingDigits(sum.d, wp - guard, rm, rep)) return roundTo(sum, p, rm, true);

        wp += guard;
        t = numerator = x = divide(minus(x1, 1, wp), plus(x1, 1, wp), wp, 1);
        x2 = times(x, x, wp, 1);
        denominator = rep = 1;
      }

      sum = t;
      denominator += 2;
    }
  }


  // Return `y` set to the exact value of `x` times `y`, which are finite.
  // `y`, a new Decimal or F, is overwritten, but the digits array it had is not, nor is `x`.
  function multiplyBy(x, y) {
    var carry, e, q, r, ri, rL, t, xdL, xi, ydL, yi,
      xd = x.d,
      yd = y.d;

    y.s *= x.s;

    // Return ±0 if either is ±0.
    if (!xd[0] || !yd[0]) {
      y.e = 0;
      y.d = [0];
      return y;
    }

    e = mathfloor(x.e / LOG_BASE) + mathfloor(y.e / LOG_BASE);
    xdL = xd.length;
    ydL = yd.length;

    // Ensure xd points to the longer array.
    if (xdL < ydL) {
      r = xd;
      xd = yd;
      yd = r;
      rL = xdL;
      xdL = ydL;
      ydL = rL;
    }

    // Initialise the result array with zeros.
    r = [];
    rL = xdL + ydL;
    for (ri = rL; ri--;) r.push(0);

    // Multiply!
    // Sum the products that contribute to each word of the result, so there is only one division per
    // word. Each product is below 1e14, so t remains below 9e15, i.e. below 2^53, and so is exact.
    carry = 0;
    for (ri = rL; --ri;) {
      t = carry;
      carry = 0;
      yi = ri > xdL ? ri - xdL : 0;
      xi = ri - yi - 1;
      for (; yi < ydL && xi >= 0;) {
        t += yd[yi++] * xd[xi--];
        if (t > 8.9e15) {
          t -= 8e15;
          carry += 8e8;
        }
      }

      q = t / BASE | 0;
      r[ri] = t - q * BASE | 0;
      carry += q;
    }

    r[0] = carry;

    // Remove trailing zeros.
    for (; !r[--rL];) r.pop();

    if (carry) ++e;
    else r.shift();

    y.d = r;
    y.e = getBase10Exponent(r, e);

    return y;
  }


  // ±Infinity, NaN.
  function nonFiniteToString(x) {
    // Unsigned.
    return String(x.s * x.s / 0);
  }


  /*
   * Parse the value of `x`, a new Decimal or F, from string `str`, without applying the exponent range.
   */
  function parseDecimal(x, str) {
    var e, i;

    // Decimal point?
    if ((e = str.indexOf('.')) > -1) str = str.replace('.', '');

    // Exponential form?
    if ((i = str.search(/e/i)) > 0) {

      // Determine exponent.
      if (e < 0) e = i;
      e += +str.slice(i + 1);
      str = str.substring(0, i);
    } else if (e < 0) {

      // Integer.
      e = str.length;
    }

    // Determine leading zeros.
    for (i = 0; str.charCodeAt(i) === 48; i++);

    return parseDigits(x, str, e, i);
  }


  /*
   * Set the digits and exponent of `x`, a new Decimal or F, from `str`, a string of decimal digits
   * with no sign, decimal point or exponent, whose value is 0.`str` * 10^`e`. `i` is the number of
   * leading zeros of `str`.
   */
  function parseDigits(x, str, e, i) {
    var len;

    // Determine trailing zeros.
    for (len = str.length; str.charCodeAt(len - 1) === 48; --len);
    str = str.slice(i, len);

    if (str) {
      len -= i;
      x.e = e = e - i - 1;
      x.d = [];

      // Transform base

      // e is the base 10 exponent.
      // i is where to slice str to get the first word of the digits array.
      i = (e + 1) % LOG_BASE;
      if (e < 0) i += LOG_BASE;

      if (i < len) {
        if (i) x.d.push(+str.slice(0, i));
        for (len -= LOG_BASE; i < len;) x.d.push(+str.slice(i, i += LOG_BASE));
        str = str.slice(i);
        i = LOG_BASE - str.length;
      } else {
        i -= len;
      }

      for (; i--;) str += '0';
      x.d.push(+str);
    } else {

      // Zero.
      x.e = 0;
      x.d = [0];
    }

    return x;
  }


  /*
   * Parse the value of a new Decimal `x` from a non-decimal string `v`, optionally with a
   * power-of-two exponent, and return it rounded to `Ctor.precision` significant digits
   * using rounding mode `Ctor.rounding`.
   *
   * `v` includes the base prefix, e.g. '0b1.1p-4', '0o7.4' or '0xff.8p+12'.
   */
  function parseNonDecimal(x, v) {
    var base, bits, d, e, i, k, maxExact, n, nd, t, truncated, wp, xd, xe,
      fractionLength = 0,
      Ctor = x.constructor,
      p = Ctor.precision,
      rm = Ctor.rounding;

    if (isHex.test(v)) {
      bits = 4;
      v = v.toLowerCase();
    } else if (isBinary.test(v)) {
      bits = 1;
    } else if (isOctal.test(v)) {
      bits = 3;
    } else {
      return;
    }

    base = 1 << bits;

    // Is there a power-of-two exponent part?
    i = v.search(/p/i);

    if (i > 0) {
      e = +v.slice(i + 1);
      v = v.slice(2, i);
      if (e < -MAX_SAFE_INTEGER || e > MAX_SAFE_INTEGER) {
        return;
      }
    } else {
      e = 0;
      v = v.slice(2);
    }

    // Remove any decimal point and count the fractional digits.
    i = v.indexOf('.');

    if (i > -1) {
      fractionLength = v.length - i - 1;
      v = v.replace('.', '');
    }

    // Remove trailing zero digits. As the base is a power of two,
    // they can be absorbed into the binary exponent `d`.
    t = v.length;

    while (t > 0 && v.charCodeAt(t - 1) == 48) --t;

    d = e + (v.length - t - fractionLength) * bits;
    v = v.slice(0, t);

    if (!v) {

      // Zero.
      x.e = 0;
      x.d = [0];
      return x;
    }

    if (d < -MAX_SAFE_INTEGER || d > MAX_SAFE_INTEGER) {
      return;
    }

    xd = convertBase(v, base, BASE);
    xe = xd.length - 1;

    // Remove trailing zero words.
    for (; xd[xe] === 0; --xe) xd.pop();

    n = new F(1, getBase10Exponent(xd, xe), xd);
    truncated = false;

    // The value is now `n` multiplied by a power of two. If the exact result would have no more
    // than `p` significant digits, compute it exactly, otherwise compute the first `p + 1` digits
    // (and sufficient guard digits) and round once.
    if (d) {
      nd = getPrecision(xd);

      if (d > 0) {

        // The exact result is an integer.
        // The number of trailing zeros of `n * 2^d` is at most the number of factors of 5 of `n`.
        // If `d` is large enough, the exact result has more than `p + 1` digits.
        maxExact = mathfloor((p + 2 + 3.34 * nd) / LOG10_2);

        if (d > maxExact) {
          wp = p + 4 * nd + 40;
          truncated = true;
        } else {
          wp = mathfloor(d * LOG10_2) + 3;
        }

        n = times(n, intPow(toF(2), d, wp));
      } else {

        // n * 2^-k = n * 5^k * 10^-k, which is exact when computed with enough digits.
        // The number of trailing zeros of `n * 5^k` is at most the number of factors of 2 of `n`.
        k = -d;
        maxExact = mathfloor((p + 2 + 3.34 * nd) / LOG10_5);

        if (k > maxExact) {
          wp = p + 4 * nd + 40;
          truncated = true;
        } else {
          wp = mathfloor(k * LOG10_5) + 3;
        }

        n = times(n, intPow(toF(5), k, wp));
        n = toF(digitsToString(n.d) + 'e' + (n.e + 1 - digitsToString(n.d).length - k));
      }
    }

    x.e = n.e;
    x.d = n.d;

    return finalise(x, p, rm, truncated);
  }


  /*
   * Return an F whose value is the nth root of `x`, rounded to `p` significant digits using rounding
   * mode `rm`.
   *
   * `x` must be finite and non-zero, and must be positive if `n` is even.
   * `n` is an integer of type number, 2 to MAX_ROOT_DEGREE.
   *
   * Newton's method is used: r = ((n - 1) * r + x / r^(n - 1)) / n
   *
   * If the relative error of r is E, then after an iteration it is about E^2 * (n - 1) / 2, so each
   * iteration doubles the number of correct digits, less at most the number of digits of n. Each is
   * therefore performed using only the number of digits that it can make correct.
   */
  function root(x, n, p, rm) {
    var c, e, i, isInexact, k, r, t,
      s = x.s,
      d = x.d,
      guard = (n + '').length + 1,
      sds = [];

    x = toPositive(x);

    // Initial estimate, correct to at least 14 significant digits.
    // It is found from the exponent and leading digits of x, so it can't overflow or underflow.
    // k is log10 of the significand of x.
    k = Math.log(d[0] + (d[1] || 0) / BASE + (d[2] || 0) / BASE / BASE) * LOG10_E -
      (d[0] + '').length + 1;
    e = mathfloor(x.e / n);
    r = toF(mathpow(10, (x.e - e * n + k) / n) + 'e' + e);

    // Work back from the number of digits required to the number of digits of the estimate.
    for (k = p + 5; k > 14; k = Math.ceil((k + guard) / 2)) sds.push(k);

    for (k = 14, i = sds.length; i--;) {

      // Remove the incorrect digits of r, as fewer digits make the division faster.
      t = roundTo(r, k + 2, 1);
      k = sds[i];
      r = n == 2 ? t : n == 3 ? times(t, t) : intPow(t, n - 1, k + guard);
      r = divide(x, r, k + guard + 2, 1);
      r = n == 2
        ? times(plus(t, r, p), 0.5)
        : divide(plus(times(t, n - 1), r, p), toF(n), k + 3, 1);
    }

    // Get the first four rounding digits. The fourth may be in error by 1.
    k = digitsToString(r.d).slice(p, p + 4);
    k += getZeroString(4 - k.length);
    isInexact = true;

    // If they are within 1 of 0000 or 5000 the root is at or near a rounding boundary, c.
    // Find which side of the boundary it is on, if either, by comparing c^n with x.
    if ((+k + 1) % 5000 < 3) {
      c = roundTo(r, p + 1, 4);

      // The maximum number of digits of c^n, which may be far too many to calculate if n is large.
      // Fewer are usually enough, so start with k digits and double k until the difference between
      // c^n and x is greater than the possible error in c^n, or until c^n is exact.
      i = n * getPrecision(c.d);

      for (k = p + 10;; k *= 2) {
        if (k > i) k = i;
        t = minus(intPow(c, n, k), x, p);
        if (k == i || t.d[0] && t.e > x.e - k) break;
      }

      // Is the root equal to c, just below c, or just above c?
      isInexact = !!t.d[0];
      r = isInexact && t.s > 0 ? minus(c, '1e' + (c.e - p - 3), p) : c;
    }

    r.s = s;

    return roundTo(r, p, rm, isInexact);
  }


  /*
   * Round `x`, a new Decimal or an F, to `sd` significant digits using rounding mode `rm`, and return it.
   * `isTruncated` is truthy if the value is known to have further non-zero digits.
   */
  function roundTo(x, sd, rm, isTruncated) {
    var digits, i, j, k, rd, roundUp, w, xdi,
      xd = x.d;

    // Infinity/NaN.
    if (!xd) return x;

    // rd: the rounding digit, i.e. the digit after the digit that may be rounded up.
    // w: the word of xd containing rd, a base 1e7 number.
    // xdi: the index of w within xd.
    // digits: the number of digits of w.
    // i: what would be the index of rd within w if all the numbers were 7 digits long (i.e. if
    // they had leading zeros)
    // j: if > 0, the actual index of rd within w (if < 0, rd is a leading zero).

    // Get the length of the first word of the digits array xd.
    for (digits = 1, k = xd[0]; k >= 10; k /= 10) digits++;
    i = sd - digits;

    // Is the rounding digit in the first word of xd?
    if (i < 0) {
      i += LOG_BASE;
      j = sd;
      w = xd[xdi = 0];

      // Get the rounding digit at index j of w.
      rd = w / mathpow(10, digits - j - 1) % 10 | 0;
    } else {
      xdi = Math.ceil((i + 1) / LOG_BASE);
      k = xd.length;
      if (xdi >= k) {
        if (isTruncated) {

          // Needed by `naturalExponential`, `naturalLogarithm` and `root`.
          for (; k++ <= xdi;) xd.push(0);
          w = rd = 0;
          digits = 1;
          i %= LOG_BASE;
          j = i - LOG_BASE + 1;
        } else {
          return x;
        }
      } else {
        w = k = xd[xdi];

        // Get the number of digits of w.
        for (digits = 1; k >= 10; k /= 10) digits++;

        // Get the index of rd within w.
        i %= LOG_BASE;

        // Get the index of rd within w, adjusted for leading zeros.
        // The number of leading zeros of w is given by LOG_BASE - digits.
        j = i - LOG_BASE + digits;

        // Get the rounding digit at index j of w.
        rd = j < 0 ? 0 : w / mathpow(10, digits - j - 1) % 10 | 0;
      }
    }

    // Are there any non-zero digits after the rounding digit?
    // When sd < 1, j < 0, so the last condition here will be truthy for non-zero values.
    isTruncated = isTruncated || xd[xdi + 1] !== void 0 ||
      (j < 0 ? w : w % mathpow(10, digits - j - 1));

    // The expression `w % mathpow(10, digits - j - 1)` returns all the digits of w to the right
    // of the digit at (left-to-right) index j, e.g. if w is 908714 and j is 2, the expression
    // will give 714.

    roundUp = rm < 4
      ? (rd || isTruncated) && (rm == 0 || rm == (x.s < 0 ? 3 : 2))
      : rd > 5 || rd == 5 && (rm == 4 || isTruncated || rm == 6 &&

        // Check whether the digit to the left of the rounding digit is odd.
        ((i > 0 ? j > 0 ? w / mathpow(10, digits - j) : 0 : xd[xdi - 1]) % 10) & 1 ||
          rm == (x.s < 0 ? 8 : 7));

    if (sd < 1 || !xd[0]) {
      xd.length = 0;
      if (roundUp) {

        // Convert sd to decimal places.
        sd -= x.e + 1;

        // 1, 0.1, 0.01, 0.001, 0.0001 etc.
        xd[0] = mathpow(10, (LOG_BASE - sd % LOG_BASE) % LOG_BASE);
        x.e = -sd || 0;
      } else {

        // Zero.
        xd[0] = x.e = 0;
      }

      return x;
    }

    // Remove excess digits.
    if (i == 0) {
      xd.length = xdi;
      k = 1;
      xdi--;
    } else {
      xd.length = xdi + 1;
      k = mathpow(10, LOG_BASE - i);

      // E.g. 56700 becomes 56000 if 7 is the rounding digit.
      // j > 0 means i > number of leading zeros of w.
      xd[xdi] = j > 0 ? (w / mathpow(10, digits - j) % mathpow(10, j) | 0) * k : 0;
    }

    if (roundUp) {
      for (;;) {

        // Is the digit to be rounded up in the first word of xd?
        if (xdi == 0) {

          // i will be the length of xd[0] before k is added.
          for (i = 1, j = xd[0]; j >= 10; j /= 10) i++;
          j = xd[0] += k;
          for (k = 1; j >= 10; j /= 10) k++;

          // if i != k the length has increased.
          if (i != k) {
            x.e++;
            if (xd[0] == BASE) xd[0] = 1;
          }

          break;
        } else {
          xd[xdi] += k;
          if (xd[xdi] != BASE) break;
          xd[xdi--] = 0;
          k = 1;
        }
      }
    }

    // Remove trailing zeros.
    for (i = xd.length; xd[--i] === 0;) xd.pop();

    return x;
  }


  // Set `x`, a new Decimal or F, to the result of an exact subtraction whose operands are equal.
  // From IEEE 754 (2008) 6.3: 0 - 0 = -0 - -0 = -0 when rounding to -Infinity.
  function setToZero(x, rm) {
    x.s = rm === 3 ? -1 : 1;
    x.e = 0;
    x.d = [0];
    return x;
  }


  /*
   * sin(x) = x - x^3/3! + x^5/5! - ...
   * |x| < pi/2
   *
   * Error bound, for use by `trig`:
   * The relative error is less than (3.7k + 1.3) * 10^(1-p), which is at most 605 * 10^-p as
   * k <= 16.
   * The scale factor 1/5^k is exact, and the scaling and the Taylor series add less than
   * 1.3 * 10^(1-p).
   * The reverse steps do not amplify the relative error, as s * g'(s) / g(s) = 5 tan(a) / tan(5a) <= 1
   * where s = sin(a), g(s) = sin(5a) and 5a <= pi/2, and each step adds truncation errors totalling
   * less than 3.7 * 10^(1-p).
   */
  function sine(x, p) {
    var k, x2,
      len = x.d.length;

    if (len < 3) {
      return x.d[0] ? taylorSeries(2, x, x, p) : x;
    }

    // Argument reduction: sin(5x) = 16*sin^5(x) - 20*sin^3(x) + 5*sin(x)
    // i.e. sin(x) = 16*sin^5(x/5) - 20*sin^3(x/5) + 5*sin(x/5)
    // and  sin(x) = sin(x/5)(5 + sin^2(x/5)(16sin^2(x/5) - 20))

    // Estimate the optimum number of times to use the argument reduction.
    k = 1.4 * Math.sqrt(len);
    k = k > 16 ? 16 : k | 0;

    x = times(x, 1 / tinyPow(5, k), p, 1);
    x = taylorSeries(2, x, x, p);

    // Reverse argument reduction
    for (; k--;) {
      x2 = times(x, x, p, 1);
      x = times(x, plus(times(x2, minus(times(x2, 16, p, 1), 20, p, 1), p, 1), 5, p, 1), p, 1);
    }

    return x;
  }


  /*
   * Return `y` set to `x` minus `y`, exactly unless their exponents are so far apart that this could
   * not affect the result when it is rounded to `p` significant digits.
   * `x` and `y` are finite. `rm` is the rounding mode, which determines the sign of an exact zero.
   * `y`, a new Decimal or F, is overwritten. `x` is not changed.
   */
  function subtractFrom(x, y, p, rm) {
    var d, e, i, j, k, len, xd, xe, xLTy, yd;

    // If signs differ...
    if (x.s != y.s) {
      y.s = -y.s;
      return addTo(x, y, p, rm);
    }

    xd = x.d;
    yd = y.d;

    // If either is zero...
    if (!xd[0] || !yd[0]) {

      // Return zero if both are zero.
      if (xd[0] == yd[0]) return setToZero(y, rm);

      // Return y negated if x is zero and y is non-zero.
      if (yd[0]) {
        y.s = -y.s;

      // Return x if y is zero and x is non-zero.
      } else {
        y.e = x.e;
        y.d = xd.slice();
      }

      return y;
    }

    // x and y are finite, non-zero numbers with the same sign.

    // Calculate base 1e7 exponents.
    e = mathfloor(y.e / LOG_BASE);
    xe = mathfloor(x.e / LOG_BASE);

    xd = xd.slice();
    k = xe - e;

    // If base 1e7 exponents differ...
    if (k) {
      xLTy = k < 0;

      if (xLTy) {
        d = xd;
        k = -k;
        len = yd.length;
      } else {
        d = yd;
        e = xe;
        len = xd.length;
      }

      // Numbers with massively different exponents would result in a very high number of
      // zeros needing to be prepended, but this can be avoided while still ensuring correct
      // rounding by limiting the number of zeros to `Math.ceil(p / LOG_BASE) + 2`.
      i = Math.max(Math.ceil(p / LOG_BASE), len) + 2;

      if (k > i) {
        k = i;
        d.length = 1;
      }

      // Prepend zeros to equalise exponents.
      d.reverse();
      for (i = k; i--;) d.push(0);
      d.reverse();

    // Base 1e7 exponents equal.
    } else {

      // Check digits to determine which is the bigger number.

      i = xd.length;
      len = yd.length;
      xLTy = i < len;
      if (xLTy) len = i;

      for (i = 0; i < len; i++) {
        if (xd[i] != yd[i]) {
          xLTy = xd[i] < yd[i];
          break;
        }
      }

      k = 0;
    }

    if (xLTy) {
      d = xd;
      xd = yd;
      yd = d;
      y.s = -y.s;
    }

    len = xd.length;

    // Append zeros to `xd` if shorter.
    // Don't add zeros to `yd` if shorter as subtraction only needs to start at `yd` length.
    for (i = yd.length - len; i > 0; --i) xd[len++] = 0;

    // Subtract yd from xd.
    for (i = yd.length; i > k;) {

      if (xd[--i] < yd[i]) {
        for (j = i; j && xd[--j] === 0;) xd[j] = BASE - 1;
        --xd[j];
        xd[i] += BASE;
      }

      xd[i] -= yd[i];
    }

    // Remove trailing zeros.
    for (; xd[--len] === 0;) xd.pop();

    // Remove leading zeros and adjust exponent accordingly.
    for (; xd[0] === 0; xd.shift()) --e;

    // Zero?
    if (!xd[0]) return setToZero(y, rm);

    y.d = xd;
    y.e = getBase10Exponent(xd, e);

    return y;
  }


  /*
   * Return tan(x) to `wp` significant digits, where 0 < x <= pi/2, and `x` and `p`, its precision, are
   * as returned by `toLessThanHalfPi` for `wp`.
   *
   * Error bound, for use by `trig`:
   * The relative error is less than 40 * 10^-wp.
   * If x > pi/4 use tan(x) = cot(pi/2 - x), as 1 - sin(x)^2 loses digits when x is near pi/2.
   * So the sine is of at most pi/4, i.e. at most 0.7072, and 1 - sin^2 >= 0.5. The relative errors are
   * then less than 10^(1-wp) for the sine after it is truncated, 1.8 * 10^(1-wp) for the square root,
   * and 10^(1-wp) for the division. The errors of `x`, of pi/2 - x and of `sine` are relatively at
   * least 10 digits smaller.
   */
  function tangent(x, p, wp) {
    var cos, isCot, sin,
      y = minus(times(getPi(p, 1), 0.5, p, 1), x, p, 1);

    isCot = compareTo(y, x) < 0;
    sin = roundTo(sine(isCot ? y : x, p), wp, 1, true);
    cos = root(minus(ONE, times(sin, sin, wp, 1), wp, 1), 2, wp, 1);

    return isCot ? divide(cos, sin, wp, 0) : divide(sin, cos, wp, 0);
  }


  // Calculate Taylor series for `cos`, `sin` and `sinh`.
  function taylorSeries(n, x, y, p, isHyperbolic) {
    var j, t,
      k = Math.ceil(p / LOG_BASE),
      u = y,
      x2 = times(x, x);

    for (;;) {
      t = divide(times(u, x2), toF(n++ * n++), p, 1);
      u = isHyperbolic ? plus(y, t, p) : minus(y, t, p);
      y = divide(times(t, x2), toF(n++ * n++), p, 1);
      t = plus(u, y, p);

      if (t.d[k] !== void 0) {
        for (j = k; t.d[j] === u.d[j] && j--;);
        if (j == -1) break;
      }

      j = u;
      u = y;
      y = t;
      t = j;
    }

    t.d.length = k + 1;

    return t;
  }


  // Exponent e must be positive and non-zero.
  function tinyPow(b, e) {
    var n = b;
    while (--e) n *= b;
    return n;
  }


  /*
   * Return a new F with the value of `v`, which is a Decimal, an F, a finite number, or a string in
   * decimal notation, optionally with a minus sign. It is not validated, so must not be user input.
   */
  function toF(v) {
    var i, x;

    if (typeof v == 'object') return new F(v.s, v.e, v.d && v.d.slice());

    x = new F(1, 0, [v]);

    // Fast path for small non-negative integers.
    if (v === ~~v && v >= 0 && v < BASE) {
      for (i = v; i >= 10; i /= 10) x.e++;
      return x;
    }

    v += '';

    if (v.charAt(0) == '-') {
      x.s = -1;
      v = v.slice(1);
    }

    return parseDecimal(x, v);
  }


  // Return [r, sd, quadrant], where r is the absolute value of `x` reduced to less than or equal to half
  // pi, with enough digits for a trigonometric function of it to be calculated to `p` significant digits
  // plus 10 guard digits, sd is the working precision required by r, and quadrant, 1 to 4, is that of `x`.
  // Throw if the precision of pi is insufficient.
  //
  // Error bound, for use by `trig`:
  // The working precision is p + 10 + d, and the absolute error of the returned value is less than
  // 80 * 10^-(p + 10 + d).
  // pi is truncated to sd digits, so it is low by less than 10^(1-sd), and the quotient t is less than
  // 10^(e+1)/pi, so the error in t * pi is less than 3.2 * 10^(e+1-sd). Truncating t * pi adds less than
  // 10^(e+1-sd), and the subtractions and half pi less than 3 * 10^(1-sd). That totals less than
  // 80 * 10^(e-sd), and sd >= p + 10 + e + d. The final truncation adds less than 10^(1-p-10-d).
  function toLessThanHalfPi(x, p) {
    var e, halfPi, isOddT, isOver, pi, r, sd, t, y,
      d = 0,
      isNeg = x.s < 0;

    x = toPositive(x);

    p += 10;

    // If abs(x) < 1 no reduction is needed, so x is exact and d = 0.
    if (x.e < 0) {
      if (p > PI_PRECISION) throw Error(precisionLimitExceeded);
      return [x, p, isNeg ? 4 : 1];
    }

    // The reduction loses about e + d digits, where e is the exponent of x, as the error in pi is
    // multiplied by the size of x, and d is the number of leading zeros in the distance from x to the
    // nearest multiple of half pi. As d is not known until x has been reduced, start with some spare
    // digits and only repeat the reduction if there were not enough.
    e = x.e;

    for (;;) {
      sd = p + e + d;

      // The spare digits must not cause the precision limit to be exceeded.
      if (sd < PI_PRECISION) sd = Math.min(sd + 20, PI_PRECISION);

      pi = getPi(sd, 1);
      halfPi = times(pi, 0.5, sd, 1);
      isOddT = false;
      r = x;

      if (compareTo(x, halfPi) > 0) {
        t = roundTo(divide(x, pi, 0, 1, 1), sd, 1);

        if (t.d[0]) {
          r = minus(x, times(t, pi, sd, 1), sd, 1);
          isOddT = isOdd(t);
        }
      }

      // 0 <= r < pi
      y = minus(halfPi, r, sd, 1);
      isOver = y.s < 0;
      if (isOver) r = minus(pi, r, sd, 1);

      // r and abs(y) are now the distances from x to the nearest even and odd multiples of half pi.
      d = r.d[0] && y.d[0] ? -Math.min(r.e, y.e) : sd - e;

      if (sd >= p + e + d) break;
    }

    // Keep only the digits that are needed, as any more would slow down the caller's calculation.
    // sd - e >= p + d, as otherwise the loop would not have ended.
    sd = p + d;

    return [roundTo(r, sd, 1), sd, isOver
      ? isOddT ? (isNeg ? 1 : 4) : (isNeg ? 3 : 2)
      : isOddT ? (isNeg ? 2 : 3) : (isNeg ? 4 : 1)];
  }


  // Return the value of the finite, non-zero F `x` as a number.
  function toNumber(x) {
    return x.s * toStringExponential(x);
  }


  // Return a new F with the absolute value of `x`.
  function toPositive(x) {
    x = toF(x);
    x.s = 1;
    return x;
  }


  /*
   * Return the value of Decimal `x` as a string in base `baseOut`.
   *
   * If the optional `sd` argument is present include a binary exponent suffix.
   */
  function toStringBinary(x, baseOut, sd, rm) {
    var base, e, i, k, len, roundUp, str, xd, y,
      Ctor = x.constructor,
      isExp = sd !== void 0;

    if (isExp) {
      checkInt32(sd, 1, MAX_DIGITS);
      if (rm === void 0) rm = Ctor.rounding;
      else checkInt32(rm, 0, 8);
    } else {
      sd = Ctor.precision;
      rm = Ctor.rounding;
    }

    if (!x.d) {
      str = nonFiniteToString(x);
    } else {
      str = toStringFixed(x);
      i = str.indexOf('.');

      // Use exponential notation according to `toExpPos` and `toExpNeg`? No, but if required:
      // maxBinaryExponent = floor((decimalExponent + 1) * log[2](10))
      // minBinaryExponent = floor(decimalExponent * log[2](10))
      // log[2](10) = 3.321928094887362347870319429489390175864

      if (isExp) {
        base = 2;
        if (baseOut == 16) {
          sd = sd * 4 - 3;
        } else if (baseOut == 8) {
          sd = sd * 3 - 2;
        }
      } else {
        base = baseOut;
      }

      // Convert the number as an integer then divide the result by its base raised to a power such
      // that the fraction part will be restored.

      // Non-integer.
      if (i >= 0) {
        str = str.replace('.', '');
        y = new F(1, str.length - i, [1]);
        y.d = convertBase(toStringFixed(y), 10, base);
        y.e = y.d.length;
      }

      xd = convertBase(str, 10, base);
      e = len = xd.length;

      // Remove trailing zeros.
      for (; xd[--len] == 0;) xd.pop();

      if (!xd[0]) {
        str = isExp ? '0p+0' : '0';
      } else {
        if (i < 0) {
          e--;
        } else {
          x = divide(new F(x.s, e, xd), y, sd, rm, 0, base);
          xd = x.d;
          e = x.e;
          roundUp = inexact;
        }

        // The rounding digit, i.e. the digit after the digit that may be rounded up.
        i = xd[sd];
        k = base / 2;
        roundUp = roundUp || xd[sd + 1] !== void 0;

        roundUp = rm < 4
          ? (i !== void 0 || roundUp) && (rm === 0 || rm === (x.s < 0 ? 3 : 2))
          : i > k || i === k && (rm === 4 || roundUp || rm === 6 && xd[sd - 1] & 1 ||
            rm === (x.s < 0 ? 8 : 7));

        xd.length = sd;

        if (roundUp) {

          // Rounding up may mean the previous digit has to be rounded up and so on.
          for (; ++xd[--sd] > base - 1;) {
            xd[sd] = 0;
            if (!sd) {
              ++e;
              xd.unshift(1);
            }
          }
        }

        // Determine trailing zeros.
        for (len = xd.length; !xd[len - 1]; --len);

        // E.g. [4, 11, 15] becomes 4bf.
        for (i = 0, str = ''; i < len; i++) str += NUMERALS.charAt(xd[i]);

        // Add binary exponent suffix?
        if (isExp) {
          if (len > 1) {
            if (baseOut == 16 || baseOut == 8) {
              i = baseOut == 16 ? 4 : 3;
              for (--len; len % i; len++) str += '0';
              xd = convertBase(str, base, baseOut);
              for (len = xd.length; !xd[len - 1]; --len);

              // xd[0] will always be be 1
              for (i = 1, str = '1.'; i < len; i++) str += NUMERALS.charAt(xd[i]);
            } else {
              str = str.charAt(0) + '.' + str.slice(1);
            }
          }

          str =  str + (e < 0 ? 'p' : 'p+') + e;
        } else if (e < 0) {
          for (; ++e;) str = '0' + str;
          str = '0.' + str;
        } else {
          if (++e > len) for (e -= len; e-- ;) str += '0';
          else if (e < len) str = str.slice(0, e) + '.' + str.slice(e);
        }
      }

      str = (baseOut == 16 ? '0x' : baseOut == 2 ? '0b' : baseOut == 8 ? '0o' : '') + str;
    }

    return x.s < 0 ? '-' + str : str;
  }


  /*
   * Return a new Decimal whose value is the cosine, sine or tangent of `x`, as given by `fn`, correctly
   * rounded to `Ctor.precision` significant digits using rounding mode `Ctor.rounding`.
   * `x` is finite and non-zero.
   * Throw if the precision of pi is insufficient.
   *
   * Calculate the result to p + n significant digits plus 10 guard digits, starting with n = 0.
   * From the error bounds in `toLessThanHalfPi`, `cosine`, `sine` and `tangent`, the error is then
   * less than 0.04 of a unit in the 5th guard digit. With d as in `toLessThanHalfPi`, the result is at
   * least 2/pi * 10^-d, and the error is less than:
   *   cos: (80 + 10 + 3321) * 10^-(p+n+10+d), absolute
   *   sin: (80 + 10) * 10^-(p+n+10+d), absolute, plus 605 * 10^-(p+n+10+d), relative
   *   tan: 40 * 10^-(p+n+10), relative
   * If abs(x) < 1 then d = 0, the reduction error is zero, and cos is greater than 0.54.
   *
   * Check the 5 guard digits from p + n + 1. If n = 0 they are the rounding digits, and unless they are
   * 00000 or 99999 (for rounding modes 0 to 3), or 50000 or 49999 (for modes 4 to 8), the exact value is
   * on the same side of every rounding boundary as the calculated value, so the result is correctly
   * rounded. Otherwise, recalculate it with more digits.
   * If n > 0, the digits before the 5 can only be wrong if there is a carry or a borrow across all 5,
   * so unless the 5 are 00000 or 99999 the digits before them are correct, whatever the rounding mode,
   * and the exact value is not on a rounding boundary, so the result is correctly rounded.
   * This ends, as the cosine, sine and tangent of a non-zero decimal number are transcendental
   * (Lindemann-Weierstrass), so they are never on a rounding boundary, unless the precision of pi is
   * insufficient.
   */
  function trig(Ctor, x, fn) {
    var isNeg, k, quadrant, r, wp,
      n = 0,
      e = x.e,
      p = Ctor.precision,
      rm = Ctor.rounding;

    // If x is tiny, the difference between the result and x (sin and tan) or 1 (cos) is too small to
    // reach a rounding boundary, so use x nudged down (sin) or up (tan), or 1 nudged down (cos).
    // x is a multiple of 10^(e+1-k), and every rounding boundary is a multiple of 5 * 10^(e-k), as
    // k > p. If k <= -2e - 3, then the difference is less than abs(x)^3/2 < 10^(e-k)/2 for sin and
    // tan, or x^2/2 < 10^(-p-2) for cos, and a nudge of 10^-(k+2) relative is less than 10^(e-k-1).
    // The nudged x is exact.
    k = fn === cosine ? p + 1 : Math.max(p + 1, getPrecision(x.d));

    if (k <= -2 * e - 3) {
      r = (fn === tangent ? plus : minus)(ONE, '1e-' + (k + 2), k + 5);
      if (fn !== cosine) r = times(toPositive(x), r);
      quadrant = x.s < 0 ? 4 : 1;
    } else {
      for (;;) {
        wp = p + n;
        if (fn === tangent) wp += 10;

        // Throws if the precision of pi is insufficient.
        k = toLessThanHalfPi(x, wp);
        quadrant = k[2];
        r = fn(k[0], k[1], wp);

        // After the first check only a run of zeros or nines matters, so pass 1 as the rounding mode.
        if (!checkRoundingDigits(r.d, p + n, n ? 1 : rm)) break;

        // abs(cos) and abs(sin) are less than 1, so if the result is within 10^-(p+1) of 1, the exact
        // value is above the highest rounding boundary below 1, which is 1 - 5 * 10^-(p+1).
        if (fn !== tangent) {
          if (compareTo(r, minus(ONE, '1e-' + (p + 1), p + 2)) >= 0) {
            r = minus(ONE, '1e-' + (p + 2), p + 2);
            break;
          }
        }

        k = getExtraDigits(x, k[1]);
        if (k < 1) throw Error(precisionLimitExceeded);
        n += k;
      }
    }

    isNeg = fn === sine ? quadrant > 2
      : fn === cosine ? quadrant == 2 || quadrant == 3
      : quadrant == 2 || quadrant == 4;

    if (isNeg) r.s = -r.s;

    return new Ctor(roundTo(r, p, rm, true));
  }


  // Does not strip trailing zeros.
  function truncate(arr, len) {
    if (arr.length > len) {
      arr.length = len;
      return true;
    }
  }


  // Decimal methods


  /*
   *  abs
   *  acos
   *  acosh
   *  add
   *  asin
   *  asinh
   *  atan
   *  atanh
   *  atan2
   *  cbrt
   *  ceil
   *  clamp
   *  clone
   *  config
   *  cos
   *  cosh
   *  div
   *  exp
   *  floor
   *  hypot
   *  ln
   *  log
   *  log2
   *  log10
   *  max
   *  min
   *  mod
   *  mul
   *  pow
   *  random
   *  rootn
   *  round
   *  set
   *  sign
   *  sin
   *  sinh
   *  sqrt
   *  sub
   *  sum
   *  tan
   *  tanh
   *  trunc
   */


  /*
   * Return a new Decimal whose value is the absolute value of `x`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function abs(x) {
    return new this(x).abs();
  }


  /*
   * Return a new Decimal whose value is the arccosine in radians of `x`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function acos(x) {
    return new this(x).acos();
  }


  /*
   * Return a new Decimal whose value is the inverse of the hyperbolic cosine of `x`, rounded to
   * `precision` significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function acosh(x) {
    return new this(x).acosh();
  }


  /*
   * Return a new Decimal whose value is the sum of `x` and `y`, rounded to `precision` significant
   * digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   * y {number|string|bigint|Decimal}
   *
   */
  function add(x, y) {
    return new this(x).plus(y);
  }


  /*
   * Return a new Decimal whose value is the arcsine in radians of `x`, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function asin(x) {
    return new this(x).asin();
  }


  /*
   * Return a new Decimal whose value is the inverse of the hyperbolic sine of `x`, rounded to
   * `precision` significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function asinh(x) {
    return new this(x).asinh();
  }


  /*
   * Return a new Decimal whose value is the arctangent in radians of `x`, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function atan(x) {
    return new this(x).atan();
  }


  /*
   * Return a new Decimal whose value is the inverse of the hyperbolic tangent of `x`, rounded to
   * `precision` significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function atanh(x) {
    return new this(x).atanh();
  }


  /*
   * Return a new Decimal whose value is the arctangent in radians of `y/x` in the range -pi to pi
   * (inclusive), rounded to `precision` significant digits using rounding mode `rounding`.
   *
   * Domain: [-Infinity, Infinity]
   * Range: [-pi, pi]
   *
   * y {number|string|bigint|Decimal} The y-coordinate.
   * x {number|string|bigint|Decimal} The x-coordinate.
   *
   * atan2(±0, -0)               = ±pi
   * atan2(±0, +0)               = ±0
   * atan2(±0, -x)               = ±pi for x > 0
   * atan2(±0, x)                = ±0 for x > 0
   * atan2(-y, ±0)               = -pi/2 for y > 0
   * atan2(y, ±0)                = pi/2 for y > 0
   * atan2(±y, -Infinity)        = ±pi for finite y > 0
   * atan2(±y, +Infinity)        = ±0 for finite y > 0
   * atan2(±Infinity, x)         = ±pi/2 for finite x
   * atan2(±Infinity, -Infinity) = ±3*pi/4
   * atan2(±Infinity, +Infinity) = ±pi/4
   * atan2(NaN, x) = NaN
   * atan2(y, NaN) = NaN
   *
   */
  function atan2(y, x) {
    y = new this(y);
    x = new this(x);
    var k, r,
      p = this.precision;

    // Either NaN
    if (!y.s || !x.s) {
      r = new this(NaN);

    // Both ±Infinity
    } else if (!y.d && !x.d) {
      r = getAngle(this, x.s > 0 ? 0.25 : 0.75, y.s);

    // x is ±Infinity or y is ±0
    } else if (!x.d || y.isZero()) {
      r = x.s < 0 ? getAngle(this, 1, y.s) : new this(y.s * 0);

    // y is ±Infinity or x is ±0
    } else if (!y.d || x.isZero()) {
      r = getAngle(this, 0.5, y.s);

    // Both non-zero and finite
    } else {
      k = p + 1 + y.sd() + x.sd();

      // If x > 0 and y/x is tiny, atan(y/x) is nearer to zero than y/x by less than abs(y/x)^3/3, which
      // is too little to reach a rounding boundary, so use y/x truncated to k digits and nudged towards
      // zero. This is unlike `trig`, as y/x may have more than k digits.
      // If k <= -2e - 2, where e = y.e - x.e is at least the exponent of y/x, both that difference and
      // the nudge are less than u, a unit in the kth digit of y/x. Every rounding boundary is a multiple
      // of u, as k > precision + 1, so only y/x truncated could be a boundary between the result and the
      // nudged value. Then its digits after the (precision + 1)th would be a run of y.sd() + x.sd() zeros,
      // which in long division is never followed by a non-zero digit, so y/x would be exact and the result
      // and the nudged value both just nearer to zero than it.
      // The product is exact.
      if (x.s > 0 && k <= -2 * (y.e - x.e) - 2) {
        r = times(divide(y, x, k, 1), minus(ONE, '1e-' + (k + 2), k + 2));
        r = new this(roundTo(r, p, this.rounding, true));
      } else {
        r = correctlyRound(this, x, arctangent2, y.s, y);
      }
    }

    return r;
  }


  /*
   * Return a new Decimal whose value is the cube root of `x`, rounded to `precision` significant
   * digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function cbrt(x) {
    return new this(x).cbrt();
  }


  /*
   * Return a new Decimal whose value is `x` rounded to an integer using `ROUND_CEIL`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function ceil(x) {
    return finalise(x = new this(x), x.e + 1, 2);
  }


  /*
   * Return a new Decimal whose value is `x` clamped to the range delineated by `min` and `max`.
   *
   * x {number|string|bigint|Decimal}
   * min {number|string|bigint|Decimal}
   * max {number|string|bigint|Decimal}
   *
   */
  function clamp(x, min, max) {
    return new this(x).clamp(min, max);
  }


  /*
   * Configure global settings for a Decimal constructor.
   *
   * `obj` is an object with one or more of the following properties,
   *
   *   precision  {number}
   *   rounding   {number}
   *   toExpNeg   {number}
   *   toExpPos   {number}
   *   maxE       {number}
   *   minE       {number}
   *   modulo     {number}
   *   crypto     {boolean|number}
   *   format     {object}
   *   defaults   {true}
   *
   * E.g. Decimal.config({ precision: 20, rounding: 4 })
   *
   * Any properties omitted from `format` are unchanged.
   *
   * If any of the values is invalid, an error is thrown and none of the settings are changed.
   *
   */
  function config(obj) {
    if (!obj || typeof obj != 'object') throw Error(decimalError + 'Object expected');
    var i, k, v,
      cfg = {},
      useDefaults = obj.defaults === true,
      ks = [
        'precision', 1, MAX_DIGITS,
        'rounding', 0, 8,
        'toExpNeg', -EXP_LIMIT, 0,
        'toExpPos', 0, EXP_LIMIT,
        'maxE', 0, EXP_LIMIT,
        'minE', -EXP_LIMIT, 0,
        'modulo', 0, 9
      ];

    for (i = 0; i < ks.length; i += 3) {
      k = ks[i];
      if (useDefaults) cfg[k] = DEFAULTS[k];
      if ((v = obj[k]) !== void 0) {
        if (mathfloor(v) === v && v >= ks[i + 1] && v <= ks[i + 2]) cfg[k] = v;
        else throw Error(invalidArgument + k + ': ' + v);
      }
    }

    if (k = 'crypto', useDefaults) cfg[k] = DEFAULTS[k];
    if ((v = obj[k]) !== void 0) {
      if (v === true || v === false || v === 0 || v === 1) {
        if (v) {
          if (typeof crypto != 'undefined' && crypto &&
            (crypto.getRandomValues || crypto.randomBytes)) {
            cfg[k] = true;
          } else {
            throw Error(cryptoUnavailable);
          }
        } else {
          cfg[k] = false;
        }
      } else {
        throw Error(invalidArgument + k + ': ' + v);
      }
    }

    // Always use a new object, so that `format` is never shared between constructors.
    if (k = 'format', useDefaults) cfg[k] = getFormat(DEFAULTS[k], {});
    if ((v = obj[k]) !== void 0) cfg[k] = getFormat(cfg[k] || this[k] || DEFAULTS[k], v);

    // All the values are valid.
    for (k in cfg) if (cfg.hasOwnProperty(k)) this[k] = cfg[k];

    return this;
  }


  /*
   * Return a new Decimal whose value is the cosine of `x`, rounded to `precision` significant
   * digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal} A value in radians.
   *
   */
  function cos(x) {
    return new this(x).cos();
  }


  /*
   * Return a new Decimal whose value is the hyperbolic cosine of `x`, rounded to precision
   * significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal} A value in radians.
   *
   */
  function cosh(x) {
    return new this(x).cosh();
  }


  /*
   * Create and return a Decimal constructor with the same configuration properties as this Decimal
   * constructor.
   *
   */
  function clone(obj) {
    var cfg, i, k, ks;

    /*
     * The Decimal constructor and exported function.
     * Return a new Decimal instance.
     *
     * v {number|string|bigint|Decimal} A numeric value.
     *
     */
    function Decimal(v) {
      var c, t,
        n = v,
        x = this;

      // Decimal called without new.
      if (!(x instanceof Decimal)) return new Decimal(n);

      // Retain a reference to this Decimal constructor, and shadow Decimal.prototype.constructor
      // which points to the initial Decimal constructor.
      x.constructor = Decimal;

      if (n instanceof Decimal || n instanceof F) {
        x.s = n.s;

        if (!n.d || n.e > Decimal.maxE) {

          // Infinity.
          x.e = NaN;
          x.d = null;
        } else if (n.e < Decimal.minE) {

          // Zero.
          x.e = 0;
          x.d = [0];
        } else {
          x.e = n.e;
          x.d = n.d.slice();
        }

        return;
      }

      t = typeof n;

      if (t == 'number') {
        if (n === 0) {
          x.s = 1 / n < 0 ? -1 : 1;
          x.e = 0;
          x.d = [0];
          return;
        }

        if (n < 0) {
          n = -n;
          x.s = -1;
        } else {
          x.s = 1;
        }

        // Fast path for small integers.
        if (n === ~~n && n < 1e7) {

          for (x.e = 0, x.d = [n]; n >= 10; n /= 10) x.e++;

          if (x.e > Decimal.maxE) {
            x.e = NaN;
            x.d = null;
          } else if (x.e < Decimal.minE) {
            x.e = 0;
            x.d[0] = 0;
          }

          return;
        }

        // Infinity or NaN?
        if (n * 0 !== 0) {
          if (!n) x.s = NaN;
          x.e = NaN;
          x.d = null;
          return;
        }

        return finalise(parseDecimal(x, n.toString()));
      }

      // An object may be a number of another type, or a Decimal from another copy of this library, so
      // use its string value. Unlike `toString`, the `valueOf` of a Decimal includes the sign of -0.
      // An array or typed array is invalid, though its string value may be a number, e.g. '7' for [7].
      // Either has a `join` method, whatever its class or realm, but a String object does not.
      if (t == 'string' || t == 'object' && n && typeof n.join != 'function' &&
        typeof (n = n.toStringTag === tag
          ? typeof n.valueOf == 'function' && n.valueOf()
          : typeof n.toString == 'function' && n.toString()) == 'string') {

        if ((c = n.charCodeAt(0)) === 45) {  // -
          n = n.slice(1);
          x.s = -1;
        } else {
          if (c === 43) n = n.slice(1);  // +
          x.s = 1;
        }

        if (isDecimal.test(n)) return finalise(parseDecimal(x, n));

        if (n === 'Infinity' || n === 'NaN') {
          if (!+n) x.s = NaN;
          x.e = NaN;
          x.d = null;
          return x;
        }

        // Get the lowercase char code of the second character.
        c = n.charCodeAt(1) | 32;

        // Remove underscores that are between digits.
        n = n.replace(c == 120 ? /([\da-f])_(?=[\da-f])/gi : /(\d)_(?=\d)/g, '$1');

        // b/B, o/O, x/X
        if (c == 98 || c == 111 || c == 120) {
          if (x = parseNonDecimal(x, n)) return x;
        } else if (isDecimal.test(n)) {
          return finalise(parseDecimal(x, n));
        }
      } else if (t == 'bigint') {
        if (n < 0) {
          n = -n;
          x.s = -1;
        } else {
          x.s = 1;
        }

        n = n.toString();

        // The absolute BigInt has no decimal point, exponent or leading zeros.
        return finalise(parseDigits(x, n, n.length, 0));
      }

      // Use v for the error message, as it is unchanged, or its class if it is an array or has no
      // string value.
      n = new Error(invalidArgument + (
        t == 'string' || v == null ? v
          : typeof v.join == 'function' || typeof v.toString != 'function' ||
            typeof (n = v.toString()) != 'string' || !n ? Object.prototype.toString.call(v) : n
      ));
      n.value = v;
      throw n;
    }

    Decimal.prototype = P;

    Decimal.ROUND_UP = 0;
    Decimal.ROUND_DOWN = 1;
    Decimal.ROUND_CEIL = 2;
    Decimal.ROUND_FLOOR = 3;
    Decimal.ROUND_HALF_UP = 4;
    Decimal.ROUND_HALF_DOWN = 5;
    Decimal.ROUND_HALF_EVEN = 6;
    Decimal.ROUND_HALF_CEIL = 7;
    Decimal.ROUND_HALF_FLOOR = 8;
    Decimal.EUCLID = 9;

    Decimal.config = Decimal.set = config;
    Decimal.clone = clone;
    Decimal.isDecimal = isDecimalInstance;

    Decimal.abs = abs;
    Decimal.acos = acos;
    Decimal.acosh = acosh;        // ES6
    Decimal.add = add;
    Decimal.asin = asin;
    Decimal.asinh = asinh;        // ES6
    Decimal.atan = atan;
    Decimal.atanh = atanh;        // ES6
    Decimal.atan2 = atan2;
    Decimal.cbrt = cbrt;          // ES6
    Decimal.ceil = ceil;
    Decimal.clamp = clamp;
    Decimal.cos = cos;
    Decimal.cosh = cosh;          // ES6
    Decimal.div = div;
    Decimal.exp = exp;
    Decimal.floor = floor;
    Decimal.hypot = hypot;        // ES6
    Decimal.ln = ln;
    Decimal.log = log;
    Decimal.log10 = log10;        // ES6
    Decimal.log2 = log2;          // ES6
    Decimal.max = max;
    Decimal.min = min;
    Decimal.mod = mod;
    Decimal.mul = mul;
    Decimal.pow = pow;
    Decimal.random = random;
    Decimal.rootn = rootn;
    Decimal.round = round;
    Decimal.sign = sign;          // ES6
    Decimal.sin = sin;
    Decimal.sinh = sinh;          // ES6
    Decimal.sqrt = sqrt;
    Decimal.sub = sub;
    Decimal.sum = sum;
    Decimal.tan = tan;
    Decimal.tanh = tanh;          // ES6
    Decimal.trunc = trunc;        // ES6

    if (obj === void 0) obj = {};

    if (obj && typeof obj == 'object' && obj.defaults !== true) {
      cfg = {};

      // Any properties omitted from `obj.format` are taken from the `format` of this constructor.
      // `this` is undefined when the initial constructor is created.
      Decimal.format = (this || DEFAULTS).format;

      ks = [
        'precision', 'rounding', 'toExpNeg', 'toExpPos', 'maxE', 'minE', 'modulo', 'crypto',
        'format'
      ];
      for (i = 0; i < ks.length;) {
        k = ks[i++];
        cfg[k] = obj[k] === void 0 ? this[k] : obj[k];
      }
      obj = cfg;
    }

    Decimal.config(obj);

    return Decimal;
  }


  /*
   * Return a new Decimal whose value is `x` divided by `y`, rounded to `precision` significant
   * digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   * y {number|string|bigint|Decimal}
   *
   */
  function div(x, y) {
    return new this(x).div(y);
  }


  /*
   * Return a new Decimal whose value is the natural exponential of `x`, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal} The power to which to raise the base of the natural log.
   *
   */
  function exp(x) {
    return new this(x).exp();
  }


  /*
   * Return a new Decimal whose value is `x` round to an integer using `ROUND_FLOOR`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function floor(x) {
    return finalise(x = new this(x), x.e + 1, 3);
  }


  /*
   * Return a new Decimal whose value is the square root of the sum of the squares of the arguments,
   * rounded to `precision` significant digits using rounding mode `rounding`.
   *
   * hypot(a, b, ...) = sqrt(a^2 + b^2 + ...)
   *
   * arguments {number|string|bigint|Decimal}, or an Array
   *
   */
  function hypot() {
    var e, n,
      args = argumentList(arguments),
      Ctor = this,
      p = Ctor.precision,
      t = toF(0),
      i = 0,
      inf = 0,
      len = args.length,
      values = [];

    for (; i < len;) {
      n = new Ctor(args[i++]);

      if (!n.d) {
        if (n.s) inf = 1;
        else t = n;
      } else if (n.d[0]) {
        values.push(n);
      }
    }

    // An infinite argument takes precedence over a NaN, same as Math.hypot.
    if (inf || !t.d || !values.length) return new Ctor(inf ? 1 / 0 : t);

    // `plus` replaces a value that is too small to be added exactly with a larger one, which is still
    // less than the last digit of the sum so far. For that not to affect the rounding of the root, add
    // the squares in descending order of exponent, and to at least 2p + 2 digits, which is the most
    // that the square of a rounding boundary can have.
    values.sort(function (a, b) { return b.e - a.e; });

    // Divide the values by a power of 10, as the exponents of their squares may be too large to be exact.
    // It is a multiple of LOG_BASE so that their digits arrays are unchanged.
    e = mathfloor(values[0].e / LOG_BASE) * LOG_BASE;

    for (i = 0, len = values.length; i < len;) {
      n = values[i++];
      n.e -= e;
      t = plus(t, times(n, n), 2 * p + 8);
    }

    t = root(t, 2, p, Ctor.rounding);
    t.e += e;

    return new Ctor(t);
  }


  /*
   * Return true if object is a Decimal instance (where Decimal is any Decimal constructor),
   * otherwise return false.
   *
   * A Decimal created by another copy of the library is recognised by its `toStringTag`. The method is
   * checked for as an object parsed from untrusted JSON can have the tag, but not a function.
   *
   */
  function isDecimalInstance(obj) {
    return obj instanceof Decimal ||
      obj && obj.toStringTag === tag && typeof obj.plus == 'function' || false;
  }


  /*
   * Return a new Decimal whose value is the natural logarithm of `x`, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function ln(x) {
    return new this(x).ln();
  }


  /*
   * Return a new Decimal whose value is the log of `x` to the base `y`, or to base 10 if no base
   * is specified, rounded to `precision` significant digits using rounding mode `rounding`.
   *
   * log[y](x)
   *
   * x {number|string|bigint|Decimal} The argument of the logarithm.
   * y {number|string|bigint|Decimal} The base of the logarithm.
   *
   */
  function log(x, y) {
    return new this(x).log(y);
  }


  /*
   * Return a new Decimal whose value is the base 2 logarithm of `x`, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function log2(x) {
    return new this(x).log(2);
  }


  /*
   * Return a new Decimal whose value is the base 10 logarithm of `x`, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function log10(x) {
    return new this(x).log();
  }


  /*
   * Return a new Decimal whose value is the maximum of the arguments.
   *
   * arguments {number|string|bigint|Decimal}, or an Array
   *
   */
  function max() {
    return maxOrMin(this, arguments, -1);
  }


  /*
   * Return a new Decimal whose value is the minimum of the arguments.
   *
   * arguments {number|string|bigint|Decimal}, or an Array
   *
   */
  function min() {
    return maxOrMin(this, arguments, 1);
  }


  /*
   * Return a new Decimal whose value is `x` modulo `y`, rounded to `precision` significant digits
   * using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   * y {number|string|bigint|Decimal}
   *
   */
  function mod(x, y) {
    return new this(x).mod(y);
  }


  /*
   * Return a new Decimal whose value is `x` multiplied by `y`, rounded to `precision` significant
   * digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   * y {number|string|bigint|Decimal}
   *
   */
  function mul(x, y) {
    return new this(x).mul(y);
  }


  /*
   * Return a new Decimal whose value is `x` raised to the power `y`, rounded to precision
   * significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal} The base.
   * y {number|string|bigint|Decimal} The exponent.
   *
   */
  function pow(x, y) {
    return new this(x).pow(y);
  }


  /*
   * Returns a new Decimal with a random value equal to or greater than 0 and less than 1, and with
   * `sd`, or `Decimal.precision` if `sd` is omitted, significant digits (or less if trailing zeros
   * are produced).
   *
   * [sd] {number} Significant digits. Integer, 1 to MAX_DIGITS inclusive.
   *
   */
  function random(sd) {
    var d, e, k, n,
      i = 0,
      r = new this(1),
      rd = [];

    if (sd === void 0) sd = this.precision;
    else checkInt32(sd, 1, MAX_DIGITS);

    k = Math.ceil(sd / LOG_BASE);

    if (!this.crypto) {
      for (; i < k;) rd[i++] = Math.random() * 1e7 | 0;

    // Browsers supporting crypto.getRandomValues.
    } else if (crypto.getRandomValues) {
      d = new Uint32Array(k);

      // Web Crypto limits each call to 65536 bytes (16384 Uint32 values).
      for (n = 0; n < k; n += 16384) {
        crypto.getRandomValues(d.subarray(n, n + 16384));
      }

      for (; i < k;) {
        n = d[i];

        // 0 <= n < 4294967296
        // Probability n >= 4.29e9, is 4967296 / 4294967296 = 0.00116 (1 in 865).
        if (n >= 4.29e9) {
          d[i] = crypto.getRandomValues(new Uint32Array(1))[0];
        } else {

          // 0 <= n <= 4289999999
          // 0 <= (n % 1e7) <= 9999999
          rd[i++] = n % 1e7;
        }
      }

    // Node.js supporting crypto.randomBytes.
    } else if (crypto.randomBytes) {

      // buffer
      d = crypto.randomBytes(k *= 4);

      for (; i < k;) {

        // 0 <= n < 2147483648
        n = d[i] + (d[i + 1] << 8) + (d[i + 2] << 16) + ((d[i + 3] & 0x7f) << 24);

        // Probability n >= 2.14e9, is 7483648 / 2147483648 = 0.0035 (1 in 286).
        if (n >= 2.14e9) {
          crypto.randomBytes(4).copy(d, i);
        } else {

          // 0 <= n <= 2139999999
          // 0 <= (n % 1e7) <= 9999999
          rd.push(n % 1e7);
          i += 4;
        }
      }

      i = k / 4;
    } else {
      throw Error(cryptoUnavailable);
    }

    k = rd[--i];
    sd %= LOG_BASE;

    // Convert trailing digits to zeros according to sd.
    if (k && sd) {
      n = mathpow(10, LOG_BASE - sd);
      rd[i] = (k / n | 0) * n;
    }

    // Remove trailing words which are zero.
    for (; rd[i] === 0; i--) rd.pop();

    // Zero?
    if (i < 0) {
      e = 0;
      rd = [0];
    } else {
      e = -1;

      // Remove leading words which are zero and adjust exponent accordingly.
      for (; rd[0] === 0; e -= LOG_BASE) rd.shift();

      // Count the digits of the first word of rd to determine leading zeros.
      for (k = 1, n = rd[0]; n >= 10; n /= 10) k++;

      // Adjust the exponent for leading zeros of the first word of rd.
      if (k < LOG_BASE) e -= LOG_BASE - k;
    }

    r.e = e;
    r.d = rd;

    // Apply minE, which a value with leading zeros may be below.
    return finalise(r);
  }


  /*
   * Return a new Decimal whose value is the nth root of `x`, rounded to `precision` significant
   * digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   * n {number} The degree of the root. Integer, 1 to MAX_ROOT_DEGREE inclusive.
   *
   */
  function rootn(x, n) {
    return new this(x).rootn(n);
  }


  /*
   * Return a new Decimal whose value is `x` rounded to an integer using rounding mode `rounding`.
   *
   * To emulate `Math.round`, set rounding to 7 (ROUND_HALF_CEIL).
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function round(x) {
    return finalise(x = new this(x), x.e + 1, this.rounding);
  }


  /*
   * Return
   *   1    if x > 0,
   *  -1    if x < 0,
   *   0    if x is 0,
   *  -0    if x is -0,
   *   NaN  otherwise
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function sign(x) {
    x = new this(x);
    return x.d ? (x.d[0] ? x.s : 0 * x.s) : x.s || NaN;
  }


  /*
   * Return a new Decimal whose value is the sine of `x`, rounded to `precision` significant digits
   * using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal} A value in radians.
   *
   */
  function sin(x) {
    return new this(x).sin();
  }


  /*
   * Return a new Decimal whose value is the hyperbolic sine of `x`, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal} A value in radians.
   *
   */
  function sinh(x) {
    return new this(x).sinh();
  }


  /*
   * Return a new Decimal whose value is the square root of `x`, rounded to `precision` significant
   * digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function sqrt(x) {
    return new this(x).sqrt();
  }


  /*
   * Return a new Decimal whose value is `x` minus `y`, rounded to `precision` significant digits
   * using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal}
   * y {number|string|bigint|Decimal}
   *
   */
  function sub(x, y) {
    return new this(x).sub(y);
  }


  function compareSparseSum(a, ai, b, bi) {
    var ap, bp;

    for (; ai >= 0 || bi >= 0; ai--, bi--) {
      ap = ai >= 0 ? a[ai][0] : -Infinity;
      bp = bi >= 0 ? b[bi][0] : -Infinity;
      if (ap !== bp) return ap > bp ? 1 : -1;
      if (a[ai][1] !== b[bi][1]) return a[ai][1] > b[bi][1] ? 1 : -1;
    }

    return 0;
  }


  function normaliseSparseSum(entries) {
    var carry = 0,
      carryPos = 0,
      i = 0,
      len = entries.length,
      out = [],
      pos, val;

    if (!len) return out;

    entries.sort(function (a, b) {
      return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
    });

    while (i < len || carry) {
      if (carry && (i >= len || entries[i][0] > carryPos)) {
        pos = carryPos;
        val = carry;
      } else {
        pos = entries[i][0];
        val = carry && pos === carryPos ? carry : 0;
      }

      carry = 0;
      while (i < len && entries[i][0] === pos) {
        val += entries[i++][1];
        if (val >= 1e15) {
          carry += mathfloor(val / BASE);
          val %= BASE;
        }
      }

      carry += mathfloor(val / BASE);
      val %= BASE;
      if (val) out.push([pos, val]);
      carryPos = pos + 1;
    }

    return out;
  }


  // Return an F whose value is the sum of the Decimals or Fs in the array `args`, rounded to `p`
  // significant digits using rounding mode `rm`. The intermediate calculations are exact.
  function addAll(args, p, rm) {
    var baseExp, borrow, d, hasNegZero, hasPosZero, hasY, i, isTruncated, j, k, len,
      lowPos, minPos, neg, negEntries, nonFinSign, pos, posEntries, sign, tailCmp, target,
      topBorrow, topPos, v, val, vd, x, xi, xp, xv, y, yi, yp, yv;

    posEntries = [];
    negEntries = [];
    nonFinSign = 0;
    hasNegZero = 0;
    hasPosZero = 0;

    for (i = 0; i < args.length; i++) {
      v = args[i];

      if (!v.d) {
        if (nonFinSign == 0) nonFinSign = v.s;
        else if (v.s != nonFinSign) nonFinSign = NaN;
      } else if (nonFinSign == 0) {
        vd = v.d;
        if (!vd[0]) {
          if (v.s < 0) hasNegZero = 1;
          else hasPosZero = 1;
        } else {
          baseExp = mathfloor(v.e / LOG_BASE);
          target = v.s > 0 ? posEntries : negEntries;
          for (j = 0; j < vd.length; j++) {
            if (vd[j]) target.push([baseExp - j, vd[j]]);
          }
        }
      }
    }

    if (nonFinSign != 0) return new F(nonFinSign, NaN, null);

    if (!posEntries.length && !negEntries.length) {
      return new F(hasNegZero && (!hasPosZero || rm === 3) ? -1 : 1, 0, [0]);
    }

    pos = normaliseSparseSum(posEntries);
    neg = normaliseSparseSum(negEntries);
    sign = 0;
    xi = pos.length - 1;
    yi = neg.length - 1;

    for (; xi >= 0 || yi >= 0; xi--, yi--) {
      xp = xi >= 0 ? pos[xi][0] : -Infinity;
      yp = yi >= 0 ? neg[yi][0] : -Infinity;
      if (xp !== yp) {
        sign = xp > yp ? 1 : -1;
        break;
      }
      if (pos[xi][1] !== neg[yi][1]) {
        sign = pos[xi][1] > neg[yi][1] ? 1 : -1;
        break;
      }
    }

    if (!sign) return new F(rm === 3 ? -1 : 1, 0, [0]);

    if (sign < 0) {
      x = neg;
      y = pos;
      i = xi;
      xi = yi;
      yi = i;
    } else {
      x = pos;
      y = neg;
    }

    topPos = x[xi][0];
    xv = x[xi][1];
    hasY = yi >= 0 && y[yi][0] === topPos;
    yv = hasY ? y[yi][1] : 0;
    topBorrow = 0;

    if (xv - yv === 1 && compareSparseSum(
      x, xi - 1, y, hasY ? yi - 1 : yi) < 0
    ) {
      topBorrow = 1;
      xi--;
      if (hasY) yi--;
      topPos--;
      while (
        !(xi >= 0 && x[xi][0] === topPos) &&
        yi >= 0 && y[yi][0] === topPos && y[yi][1] === BASE - 1
      ) {
        yi--;
        topPos--;
      }
      if (compareSparseSum(x, xi, y, yi) >= 0) {
        yi++;
        topPos++;
      }
    }

    k = Math.ceil(p / LOG_BASE);
    minPos = xi >= 0 ? x[0][0] : topPos;
    if (yi >= 0 && y[0][0] < minPos) minPos = y[0][0];
    lowPos = topPos - k > minPos ? topPos - k : minPos;
    len = topPos - lowPos + 1;
    d = new Array(len);

    for (i = topPos, j = 0; j < len; i--, j++) {
      xv = xi >= 0 && x[xi][0] === i ? x[xi--][1] : 0;
      yv = yi >= 0 && y[yi][0] === i ? y[yi--][1] : 0;
      d[j] = xv - yv;
    }

    if (topBorrow) d[0] += BASE;

    tailCmp = compareSparseSum(x, xi, y, yi);
    borrow = tailCmp < 0 ? 1 : 0;
    isTruncated = tailCmp !== 0;

    for (j = len - 1; j >= 0; j--) {
      val = d[j] - borrow;
      if (val < 0) {
        val += BASE;
        borrow = 1;
      } else {
        borrow = 0;
      }
      d[j] = val;
    }

    while (d.length > 1 && d[d.length - 1] === 0) d.pop();

    return roundTo(new F(sign, getBase10Exponent(d, topPos), d), p, rm, isTruncated);
  }


  /*
   * Return a new Decimal whose value is the sum of the arguments, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   * Only the result is rounded, not the intermediate calculations.
   *
   * arguments {number|string|bigint|Decimal}, or an Array
   *
   */
  function sum() {
    var i,
      args = argumentList(arguments),
      Ctor = this,
      len = args.length,
      values = [];

    if (len == 2) return new Ctor(args[0]).plus(args[1]);

    for (i = 0; i < len; i++) values.push(new Ctor(args[i]));

    return new Ctor(addAll(values, Ctor.precision, Ctor.rounding));
  }


  /*
   * Return a new Decimal whose value is the tangent of `x`, rounded to `precision` significant
   * digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal} A value in radians.
   *
   */
  function tan(x) {
    return new this(x).tan();
  }


  /*
   * Return a new Decimal whose value is the hyperbolic tangent of `x`, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   * x {number|string|bigint|Decimal} A value in radians.
   *
   */
  function tanh(x) {
    return new this(x).tanh();
  }


  /*
   * Return a new Decimal whose value is `x` truncated to an integer.
   *
   * x {number|string|bigint|Decimal}
   *
   */
  function trunc(x) {
    return finalise(x = new this(x), x.e + 1, 1);
  }


  // Create and configure initial Decimal constructor.
  Decimal = clone(DEFAULTS);
  P.constructor.prototype.constructor = Decimal;
  Decimal['default'] = Decimal.Decimal = Decimal;

  // Create the internal constants.
  PI = toF(PI);
  ONE = toF(1);


  // Export.


  // AMD.
  if (typeof define == 'function' && define.amd) {
    define(function () {
      return Decimal;
    });

  // Node and other environments that support module.exports.
  } else if (typeof module != 'undefined' && module.exports) {
    if (typeof Symbol == 'function' && typeof Symbol.iterator == 'symbol') {
      P[Symbol['for']('nodejs.util.inspect.custom')] = P.toString;
      P[Symbol.toStringTag] = 'Decimal';
    }

    module.exports = Decimal;

  // Browser.
  } else {
    if (!globalScope) {
      globalScope = typeof self != 'undefined' && self && self.self == self ? self : window;
    }

    noConflict = globalScope.Decimal;
    Decimal.noConflict = function () {
      globalScope.Decimal = noConflict;
      return Decimal;
    };

    globalScope.Decimal = Decimal;
  }
})(this);
