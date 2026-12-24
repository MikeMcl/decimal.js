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

    // The natural logarithm of 10 (1025 digits).
    LN10 = '2.3025850929940456840179914546843642076011014886287729760333279009675726096773524802359972050895982983419677840422862486334095254650828067566662873690987816894829072083255546808437998948262331985283935053089653777326288461633662222876982198867465436674744042432743651550489343149393914796194044002221051017141748003688084012647080685567743216228355220114804663715659121373450747856947683463616792101806445070648000277502684916746550586856935673420670581136429224554405758925724208241314695689016758940256776311356919292033376587141660230105703089634572075440370847469940168269282808481184289314848524948644871927809676271275775397027668605952496716674183485704422507197965004714951050492214776567636938662976979522110718264549734772662425709429322582798502585509785265383207606726317164309505995087807523710333101197857547331541421808427543863591778117054309827482385045648019095610299291824318237525357709750539565187697510374970888692180205189339507238539205144634197265287286965110862571492198849978748873771345686209167058',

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


    Decimal, inexact, intPowTruncated, noConflict, quadrant,
    external = true,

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

    LN10_PRECISION = LN10.length - 1,
    PI_PRECISION = PI.length - 1,

    // Decimal.prototype object
    P = { toStringTag: tag };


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
    var i, j, xd, xdL, xs, yd, ydL, ys,
      x = this;

    y = new x.constructor(y);

    if (tolerance !== void 0) return compareWithin(x, y, tolerance);

    xd = x.d;
    yd = y.d;
    xs = x.s;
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
    var x = this;

    // ±0, ±Infinity or NaN?
    return x.d && x.d[0] ? root(x, 3) : new x.constructor(x);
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
    return divide(this, new this.constructor(y));
  };


  /*
   * Return a new Decimal whose value is the integer part of dividing the value of this Decimal
   * by the value of `y`, rounded to `precision` significant digits using rounding mode `rounding`.
   *
   */
  P.dividedToIntegerBy = P.divToInt = function (y) {
    var x = this,
      Ctor = x.constructor;
    return finalise(divide(x, new Ctor(y), 0, 1, 1), Ctor.precision, Ctor.rounding);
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
    var r,
      x = this,
      Ctor = x.constructor,
      pr = Ctor.precision;

    if (!x.isFinite()) return new Ctor(x.s ? 1 / 0 : NaN);
    if (x.isZero()) return new Ctor(1);

    // If abs(x) > (maxE + 4) * ln(10), then cosh(x) > e^abs(x) / 2 > 10^(maxE + 1), so it
    // overflows. See `P.sinh`.
    if (x.abs().gt((Ctor.maxE + 4) / LOG10_E)) return new Ctor(1 / 0);

    // If x is tiny, cosh(x) - 1 < x^2 is too small to reach a rounding boundary, so use 1 nudged up.
    // As in `trig`, if pr + 1 <= -2 * x.e - 3, then x^2 < 10^-(pr+2), and both cosh(x) and the nudged 1
    // are between 1 and 1 + 5 * 10^-pr, the lowest rounding boundary above it. The nudged 1 is exact,
    // and with `external` false it does not underflow before it is rounded.
    if (pr + 1 <= -2 * x.e - 3) {
      external = false;
      r = new Ctor(1).plus('1e-' + (pr + 2));
      external = true;
      return finalise(r, pr, Ctor.rounding, true);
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
      pr = Ctor.precision;

    if (!x.isFinite()) return new Ctor(x.s);
    if (x.isZero()) return new Ctor(x);

    // If x is tiny, tanh(x) rounds as sin(x) does, as both are nearer to zero than x by less than
    // abs(x)^3/2. `trig` has the same condition.
    if (Math.max(pr + 1, x.sd()) <= -2 * x.e - 3) return trig(Ctor, x, sine);

    // 1 - abs(tanh(x)) < 2e^(-2abs(x)), which if abs(x) > (pr + 2) * ln(10) / 2 + 0.35 is less than
    // 10^-(pr+2), so abs(tanh(x)) and 1 nudged down are both between 1 - 5 * 10^-(pr+1), the highest
    // rounding boundary below 1, and 1. So use 1 nudged down, with the sign of x. It is exact, and
    // with `external` false it does not underflow before it is rounded.
    if (x.abs().gt((pr + 2) / LOG10_E / 2 + 0.35)) {
      external = false;
      r = new Ctor(1).minus('1e-' + (pr + 2));
      external = true;
      r.s = x.s;
      return finalise(r, pr, Ctor.rounding, true);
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

    // Default base is 10.
    if (base == null) {
      base = new Ctor(10);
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
    // log[base](arg) is either rational, p/q, when arg^q = base^p, or transcendental
    // (Gelfond-Schneider), so only an exact result can be on a rounding boundary or have a run of
    // zeros or nines that never ends, and `isExactPower` checks for one.
    return correctlyRound(Ctor, arg, function (Ctor, x, b, sd) {
      var r;

      if (isBase10 && sd + 10 > LN10_PRECISION) return;
      external = false;
      r = naturalLogarithm(x, sd, true);

      if (r) {
        d = isBase10 ? getLn10(Ctor, sd + 10) : naturalLogarithm(b, sd, true);
        r = d && divide(r, d, sd + 10, 1);
      }

      external = true;
      return r;

    // The result is negative if one of arg and base is less than 1 and the other is not.
    }, (arg.e < 0) == (base.e < 0) ? 1 : -1, base, function (t) {
      return isExactPower(Ctor, base, t, arg);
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
    var d, e, i, j, k, len, pr, rm, xd, xe, xLTy, yd,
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

    // If signs differ...
    if (x.s != y.s) {
      y.s = -y.s;
      return x.plus(y);
    }

    xd = x.d;
    yd = y.d;
    pr = Ctor.precision;
    rm = Ctor.rounding;

    // If either is zero...
    if (!xd[0] || !yd[0]) {

      // Return y negated if x is zero and y is non-zero.
      if (yd[0]) y.s = -y.s;

      // Return x if y is zero and x is non-zero.
      else if (xd[0]) y = new Ctor(x);

      // Return zero if both are zero.
      // From IEEE 754 (2008) 6.3: 0 - 0 = -0 - -0 = -0 when rounding to -Infinity.
      else return new Ctor(rm === 3 ? -0 : 0);

      return external ? finalise(y, pr, rm) : y;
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
      // rounding by limiting the number of zeros to `Math.ceil(pr / LOG_BASE) + 2`.
      i = Math.max(Math.ceil(pr / LOG_BASE), len) + 2;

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
    for (i = 0; xd[i] === 0; ++i) --e;
    if (i) xd = xd.slice(i);

    // Zero?
    if (!xd[0]) return new Ctor(rm === 3 ? -0 : 0);

    y.d = xd;
    y.e = getBase10Exponent(xd, e);

    return external ? finalise(y, pr, rm) : y;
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
      Ctor = x.constructor;

    y = new Ctor(y);

    // Return NaN if x is ±Infinity or NaN, or y is NaN or ±0.
    if (!x.d || !y.s || y.d && !y.d[0]) return new Ctor(NaN);

    m = Ctor.modulo;

    // The sign of the remainder (for modes 4 to 8, only if it is zero or y is ±Infinity).
    s = m == 0 ? -x.s : m == 2 ? -y.s : m == 3 ? y.s : m == 9 ? 1 : x.s;

    // If y is ±Infinity, return x if it is zero or has the sign s, else return Infinity with sign s.
    if (!y.d) {
      if (x.d[0] && x.s != s) return new Ctor(s / 0);
      r = finalise(new Ctor(x), Ctor.precision, Ctor.rounding);
      r.s = s;
      return r;
    }

    // Prevent rounding of intermediate calculations.
    external = false;

    // Express the gap in base 1e7 digits so it is always a safe integer.
    xe = mathfloor(x.e / LOG_BASE) - x.d.length + 1;
    ye = mathfloor(y.e / LOG_BASE) - y.d.length + 1;
    shift = xe - ye;

    // Only reduce a large gap, as for a smaller one the division below is about as fast or faster.
    // The margin of 200 base 1e7 digits beyond the length of y was found by timing.
    if (x.d[0] && shift > y.d.length + 200) {

      // Reduce the dividend modulo 2|y| by repeated squaring, preserving the parity
      // of the quotient for ROUND_HALF_EVEN.
      x = new Ctor(x);
      x.e -= xe * LOG_BASE;
      d = y.times(2);
      d.e -= ye * LOG_BASE;
      k = new Ctor(BASE);

      for (; shift; shift = mathfloor(shift / 2)) {
        if (shift % 2) {
          x = x.times(k);
          x = x.minus(divide(x, d, 0, 1, 1).times(d));
        }

        if (shift > 1) {
          k = k.times(k);
          k = k.minus(divide(k, d, 0, 1, 1).times(d));
        }
      }

      if (x.d[0]) x.e += ye * LOG_BASE;
    }

    if (m == 9) {

      // Euclidean division: q = sign(y) * floor(x / abs(y))
      // result = x - q * y    where  0 <= result < abs(y)
      q = divide(x, y.abs(), 0, 3, 1);
      q.s *= y.s;
    } else {
      q = divide(x, y, 0, m, 1);
    }

    r = x.minus(q.times(y));

    external = true;

    finalise(r, Ctor.precision, Ctor.rounding);

    // The sign of a zero must not depend on the rounding mode used by the subtraction.
    if (r.isZero()) r.s = s;

    return r;
  };


  /*
   * Return a new Decimal whose value is the natural exponential of the value of this Decimal,
   * i.e. the base e raised to the power the value of this Decimal, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   */
  P.naturalExponential = P.exp = function () {
    return naturalExponential(this);
  };


  /*
   * Return a new Decimal whose value is the natural logarithm of the value of this Decimal,
   * rounded to `precision` significant digits using rounding mode `rounding`.
   *
   */
  P.naturalLogarithm = P.ln = function () {
    return naturalLogarithm(this);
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
    var carry, d, e, i, k, len, pr, rm, xd, yd,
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

     // If signs differ...
    if (x.s != y.s) {
      y.s = -y.s;
      return x.minus(y);
    }

    xd = x.d;
    yd = y.d;
    pr = Ctor.precision;
    rm = Ctor.rounding;

    // If either is zero...
    if (!xd[0] || !yd[0]) {

      // Return x if y is zero.
      // Return y if y is non-zero.
      if (!yd[0]) y = new Ctor(x);

      return external ? finalise(y, pr, rm) : y;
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

      // Limit number of zeros prepended to max(ceil(pr / LOG_BASE), len) + 1.
      k = Math.ceil(pr / LOG_BASE);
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

    return external ? finalise(y, pr, rm) : y;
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

    return n == 1 ? finalise(new Ctor(x), Ctor.precision, Ctor.rounding) : root(x, n);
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

    return d ? root(x, 2) : new Ctor(x);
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
    var carry, e, i, k, r, rL, t, xdL, ydL,
      x = this,
      Ctor = x.constructor,
      xd = x.d,
      yd = (y = new Ctor(y)).d;

    y.s *= x.s;

     // If either is NaN, ±Infinity or ±0...
    if (!xd || !xd[0] || !yd || !yd[0]) {

      return new Ctor(!y.s || xd && !xd[0] && !yd || yd && !yd[0] && !xd

        // Return NaN if either is NaN.
        // Return NaN if x is ±0 and y is ±Infinity, or y is ±0 and x is ±Infinity.
        ? NaN

        // Return ±Infinity if either is ±Infinity.
        // Return ±0 if either is ±0.
        : !xd || !yd ? y.s / 0 : y.s * 0);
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
    for (i = rL; i--;) r.push(0);

    // Multiply!
    for (i = ydL; --i >= 0;) {
      carry = 0;
      for (k = xdL + i; k > i;) {
        t = r[k] + yd[i] * xd[k - i - 1] + carry;
        r[k--] = t % BASE | 0;
        carry = t / BASE | 0;
      }

      r[k] = (r[k] + carry) % BASE | 0;
    }

    // Remove trailing zeros.
    for (; !r[--rL];) r.pop();

    if (carry) ++e;
    else r.shift();

    y.d = r;
    y.e = getBase10Exponent(r, e);

    return external ? finalise(y, Ctor.precision, Ctor.rounding) : y;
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
      external = false;
      x = finalise(new Ctor(x), x.e + 1, Ctor.rounding);
      external = true;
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
      x = this,
      Ctor = x.constructor;

    if (dp === void 0) {
      str = toStringExponential(x);
    } else {
      checkInt32(dp, 0, MAX_DIGITS);

      if (rm === void 0) rm = Ctor.rounding;
      else checkInt32(rm, 0, 8);

      // The rounded string can exceed the exponent limits.
      external = false;
      x = finalise(new Ctor(x), dp + 1, rm);
      external = true;

      str = toStringExponential(x, dp + 1);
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

      y = new Ctor(x);

      // The rounded string can exceed the exponent limits.
      external = false;
      finalise(y, dp + x.e + 1, rm);
      external = true;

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
   * places, and zeros are appended only if it has fewer than `min`. Either can be omitted.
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
    var d, d0, d1, d2, e, k, n, n0, n1, pr, q, r, xn, xden,
      x = this,
      xd = x.d,
      Ctor = x.constructor;

    if (maxD != null) {
      maxD = new Ctor(maxD);
      if (!maxD.isInt() || maxD.lt(1)) throw Error(invalidArgument + maxD);
    }

    if (!xd) return new Ctor(x);

    n1 = d0 = new Ctor(1);
    d1 = n0 = new Ctor(0);

    // If |x| * maxD < 0.1 the nearest fraction is zero. This also means that the precision required
    // below is limited by the number of digits of x and maxD, however small x is.
    if (maxD != null && x.e + maxD.e < -2) {
      n0.s = x.s;
      return [n0, d0];
    }

    d = new Ctor(d1);
    e = d.e = getPrecision(xd) - x.e - 1;
    k = e % LOG_BASE;
    d.d[0] = mathpow(10, k < 0 ? LOG_BASE + k : k);

    // d is 10**e, the minimum max-denominator needed.
    if (maxD == null || maxD.gt(d)) maxD = e > 0 ? d : n1;

    // The precision required. Check it before any state is changed.
    e = Math.max(xd.length * LOG_BASE * 2, e + 1);
    if (e > MAX_DIGITS) throw Error(precisionLimitExceeded);

    external = false;
    n = new Ctor(digitsToString(xd));
    xn = n;
    xden = d;
    pr = Ctor.precision;
    Ctor.precision = e;

    for (;;)  {
      q = divide(n, d, 0, 1, 1);
      d2 = d0.plus(q.times(d1));
      if (d2.cmp(maxD) == 1) break;
      d0 = d1;
      d1 = d2;
      d2 = n1;
      n1 = n0.plus(q.times(d2));
      n0 = d2;
      d2 = d;
      d = n.minus(q.times(d2));
      if (d.isZero()) break;
      n = d2;
    }

    d2 = divide(maxD.minus(d0), d1, 0, 1, 1);
    n0 = n0.plus(d2.times(n1));
    d0 = d0.plus(d2.times(d1));
    // Determine which fraction is closer to x, n0/d0 or n1/d1, by exact comparison
    // using cross-multiplication: |n1/d1 - xn/xden| <= |n0/d0 - xn/xden| is equivalent
    // to |n1*xden - xn*d1| * d0 <= |n0*xden - xn*d0| * d1.
    r = n1.times(xden).minus(xn.times(d1)).abs().times(d0)
        .cmp(n0.times(xden).minus(xn.times(d0)).abs().times(d1)) < 1
        ? [n1, d1] : [n0, d0];

    r[0].s = x.s;

    Ctor.precision = pr;
    external = true;

    return r;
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

      external = false;
      x = divide(x, y, 0, rm, 1).times(y);
      external = true;
      finalise(x);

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
    var e, k, pr, r, rm, s,
      x = this,
      Ctor = x.constructor,
      yn = +(y = new Ctor(y));

    // Either ±Infinity, NaN or ±0?
    // Only the parity and sign of a finite y, and whether abs(x) is below or above 1, matter here.
    if (!x.d || !y.d || !x.d[0] || !y.d[0]) {
      return new Ctor(mathpow(
        x.d && x.d[0] ? 1 + x.abs().cmp(1) / 2 : +x,
        y.d && y.d[0] ? y.s * (y.isInt() && isOdd(y) ? 1 : 2) : yn
      ));
    }

    x = new Ctor(x);

    if (x.eq(1)) return x;

    pr = Ctor.precision;
    rm = Ctor.rounding;

    if (y.eq(1)) return finalise(x, pr, rm);

    // y exponent
    e = mathfloor(y.e / LOG_BASE);

    // If y is a small integer use the 'exponentiation by squaring' algorithm.
    // Calculate x^k to sd = pr + e significant digits plus guard digits, starting with e = 0. If no
    // value was truncated, x^k is exact, so round it, or for a negative y divide 1 by it, which is
    // also correctly rounded. Otherwise, as `correctlyRound` does, check the 5 digits after sd,
    // which by the error bound in `intPow` are correct to within one unit in the last of them,
    // and if the result may be at or near a rounding boundary, recalculate it with more digits.
    // This ends, as with enough digits nothing is truncated.
    if (e >= y.d.length - 1 && (k = yn < 0 ? -yn : yn) <= MAX_SAFE_INTEGER) {
      for (e = 0;;) {
        r = intPow(Ctor, x, k, pr + e);

        // Divide r directly: passing it to the constructor (as div does) would apply minE and maxE
        // to the intermediate value x^-y instead of only to the result.
        if (!intPowTruncated) return y.s < 0 ? divide(new Ctor(1), r, pr, rm) : finalise(r, pr, rm);

        // 1/r is truncated to the 5 digits after sd. As r has a relative error less than
        // 10^-(sd+5), so does 1/r, to first order.
        if (y.s < 0) {
          r = divide(new Ctor(1), r, pr + e + 5, 1);

          // Underflow to zero or overflow to Infinity.
          if (!r.d || !r.d[0]) return r;
        }

        // After the first check only a run of zeros or nines matters, so pass 1 as the rounding
        // mode.
        if (!checkRoundingDigits(r.d, pr + e, e ? 1 : rm)) return finalise(r, pr, rm);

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
    external = false;

    // Estimate log10(abs(r)) from y and x, or from y and x - 1 if x is near 1, as then ln(x) is
    // about x - 1, and +x may be 1. The error is far less than 0.001.
    if ((x.e == 0 || x.e == -1) && Math.abs(+x - 1) < 1e-3) {
      e = x.minus(1);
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
      external = true;
      return new Ctor(k > 0 ? s / 0 : s * 0);
    }

    // Calculate ln(x) to pr + k significant digits plus guard digits, where k is the number of digits
    // of the integer part of r, so that the error of ln(x) multiplied by y is small enough. See the
    // error bound below. Start with k from the estimate, and recalculate ln(x) if r has more digits.
    k = Math.max(0, mathfloor(e + 1e-3) + 1);
    r = y.times(naturalLogarithm(x, pr + k));
    e = Math.max(0, r.e + 1);
    if (e > k) r = y.times(naturalLogarithm(x, pr + e));
    k = e;

    // Overflow or underflow, if r is more than (maxE + 4)*ln(10) or less than (minE - 4)*ln(10).
    if (+r > (Ctor.maxE + 4) / LOG10_E || +r < (Ctor.minE - 4) / LOG10_E) {
      external = true;
      return new Ctor(r.s > 0 ? s / 0 : s * 0);
    }

    // If abs(r) < 10^-(pr + 2), there is no rounding boundary between exp(r) and 1 + r, so round
    // 1 + r. The boundaries nearest to 1, other than 1 itself, are at least 5 * 10^-(pr + 1) from it,
    // and both values are on the same side of 1, as r has the right sign.
    if (r.e < -pr - 2) {
      r = r.plus(1);
      r.s = s;
      external = true;
      return finalise(r, pr, rm);
    }

    e = Math.abs(+r) < 3.3 ? 1 : 0;
    external = true;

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
    // x^y is exact only if y = p/q in lowest terms and x is the qth power of a rational number
    // (Gelfond-Schneider), so only an exact x^y can be on a rounding boundary or have a run of zeros
    // or nines that never ends, and `isExactPower` checks for one.
    return correctlyRound(Ctor, x, function (Ctor, x, y, sd) {
      var t;
      external = false;
      t = sd == pr ? r : naturalLogarithm(x, sd + k, true);
      if (t) t = naturalExponential(sd == pr ? t : y.times(t), sd + e);
      external = true;
      return t;
    }, s, y, function (t) {
      return isExactPower(Ctor, x, y, t);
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
    var str,
      x = this,
      Ctor = x.constructor;

    if (sd === void 0) {
      str = x.e <= Ctor.toExpNeg || x.e >= Ctor.toExpPos ? toStringExponential(x) : toStringFixed(x);
    } else {
      checkInt32(sd, 1, MAX_DIGITS);

      if (rm === void 0) rm = Ctor.rounding;
      else checkInt32(rm, 0, 8);

      // The rounded string can exceed the exponent limits.
      external = false;
      x = finalise(new Ctor(x), sd, rm);
      external = true;

      str = sd <= x.e || x.e <= Ctor.toExpNeg ? toStringExponential(x, sd) : toStringFixed(x, sd);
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
   *  arccosine                P.acos, correctlyRound
   *  arccotangent             arccosine, arcsine, arctangent, arctangent2
   *  arcosh                   P.acosh, correctlyRound
   *  arcoth                   arcosh, arsinh, artanh
   *  arcsine                  P.asin, correctlyRound
   *  arctangent               P.atan, correctlyRound
   *  arctangent2              correctlyRound, atan2
   *  argumentList             hypot, max, min, sum
   *  arsinh                   P.asinh, arcosh, correctlyRound
   *  artanh                   P.atanh, correctlyRound
   *  digitsToString           P.toBigInt, P.toFraction, P.toPower, factorTwosAndFives, isIntPow,
   *                           toStringExponential, toStringFixed, naturalExponential,
   *                           naturalLogarithm, parseNonDecimal, root
   *  checkInt32               P.rootn, P.toDecimalPlaces, P.toExponential, P.toFixed, P.toFormat,
   *                           P.toNearest, P.toPrecision, P.toSignificantDigits, toStringBinary,
   *                           random
   *  checkRoundingDigits      P.toPower, correctlyRound, naturalExponential, naturalLogarithm, trig
   *  compareWithin            P.comparedTo
   *  convertBase              toStringBinary, parseNonDecimal
   *  correctlyRound           P.acos, P.acosh, P.asin, P.asinh, P.atan, P.atanh, P.cosh,
   *                           P.logarithm, P.sinh, P.tanh, P.toPower, atan2
   *  cos                      trig
   *  divide                   P.dividedBy, P.dividedToIntegerBy, P.logarithm, P.modulo,
   *                           P.toFraction, P.toNearest, toStringBinary,
   *                           naturalExponential, naturalLogarithm, root, tangent, taylorSeries,
   *                           atan2
   *  factorTwosAndFives       isExactPower
   *  finalise                 P.absoluteValue, P.ceil, P.cosh,
   *                           P.dividedToIntegerBy, P.floor, P.minus,
   *                           P.modulo, P.negated, P.plus, P.rootn, P.round, P.tanh,
   *                           P.times, P.toBigInt, P.toDecimalPlaces, P.toExponential, P.toFixed,
   *                           P.toNearest, P.toPower, P.toPrecision, P.toSignificantDigits,
   *                           P.truncated, arccotangent, arcosh, arcoth, arsinh, correctlyRound,
   *                           divide, getAngle, getLn10, getPi, hyperbolicSine, isExactPower,
   *                           naturalExponential, naturalLogarithm, root, tangent,
   *                           toLessThanHalfPi, trig, atan2, ceil, floor, round, trunc,
   *                           parseNonDecimal
   *  getAngle                 P.acos, P.asin, P.atan, atan2
   *  getBase10Exponent        P.minus, P.plus, P.times, parseNonDecimal
   *  getExtraDigits           trig
   *  getFormat                P.toFormat, config
   *  getLn10                  P.logarithm, naturalLogarithm
   *  getPi                    arctangent2, tangent, toLessThanHalfPi
   *  getPrecision             P.precision, P.toFraction, parseNonDecimal, root
   *  getZeroString            P.toBigInt, digitsToString, root, toStringExponential, toStringFixed
   *  hyperbolicCosine         P.cosh, correctlyRound
   *  hyperbolicSine           P.sinh, correctlyRound, hyperbolicCosine, hyperbolicTangent
   *  hyperbolicTangent        P.tanh, correctlyRound
   *  intPow                   P.toPower, isIntPow, parseNonDecimal, root
   *  isArray                  P.toFormat, argumentList, getFormat
   *  isExactPower             P.logarithm, P.toPower
   *  isIntPow                 isExactPower
   *  isOdd                    P.toPower, toLessThanHalfPi
   *  maxOrMin                 max, min
   *  naturalExponential       P.naturalExponential, P.toPower
   *  naturalLogarithm         P.logarithm, P.naturalLogarithm, P.toPower, naturalExponential
   *  nonFiniteToString        toStringExponential, toStringFixed, toStringBinary
   *  parseDecimal             Decimal
   *  parseDigits              Decimal, parseDecimal
   *  parseNonDecimal          Decimal
   *  root                     P.cubeRoot, P.rootn, P.squareRoot, isExactPower
   *  setRange                 correctlyRound, trig
   *  sin                      P.asinh, P.atan, P.tanh, tangent, trig
   *  tangent                  P.asin, P.atanh, P.sinh, trig
   *  taylorSeries             cos, hyperbolicSine, sin
   *  toLessThanHalfPi         trig
   *  toStringBinary           P.toBinary, P.toHexadecimal, P.toOctal
   *  toStringExponential      P.toExponential, P.toPrecision, P.toString, P.valueOf
   *  toStringFixed            P.toFixed, P.toPrecision, P.toString, P.valueOf, toStringBinary
   *  trig                     P.asin, P.asinh, P.atan, P.atanh, P.cos, P.sin, P.sinh, P.tan,
   *                           P.tanh
   *  truncate                 intPow
   *
   *  Throws:                  P.logarithm, P.precision, P.toFormat, P.toFraction, checkInt32,
   *                           compareWithin, getAngle, getFormat, getLn10, getPi,
   *                           naturalLogarithm, trig, config, random, Decimal
   */


  // Return acos(x), where -1 < x < 1. For use by `correctlyRound`.
  // cot(acos(x) / 2) = sqrt((1 + x) / (1 - x))
  function arccosine(Ctor, x) {
    var one = new Ctor(1);
    return arccotangent(Ctor, one.plus(x).div(one.minus(x)).sqrt()).times(2);
  }


  /*
   * Return the angle, greater than 0 and at most pi/2, whose cotangent is `c`, where c >= 0.
   * `Ctor.rounding` must be 1, and `Ctor.minE` and `Ctor.maxE` must be at their limits.
   *
   * cot(a/2) = cot(a) + sqrt(cot(a)^2 + 1)
   * atan(t) = t - t^3/3 + t^5/5 - t^7/7 + ...    where t = 1 / cot(a)
   *
   * Error bound, for use by `correctlyRound`, where P is `Ctor.precision`:
   * The relative error, including that of `c` and of the doubling in `arccosine` and `arctangent2`, is
   * less than (3k + 7m + 75) * 10^(1-P), where k is the number of halvings and m is the number of terms.
   * In units of 10^(1-P): c has an error of at most 5, and each halving adds at most 3. Neither a
   * halving nor the final arctangent magnifies a relative error.
   * Each term is calculated to the last digit of the sum, so it adds at most 7, but as the sum may lose
   * a digit at the first subtraction, the first term may add ten times that. The division, the
   * omitted terms and the final multiplications add at most 5.
   */
  function arccotangent(Ctor, c) {
    var i, k, p, r, t, t2,
      n = 1,
      pr = Ctor.precision;

    // Estimate the optimum number of halvings. Fewer are needed if the angle is already small.
    // As pr >= 10 there are at least two if c < 10, so t <= tan(pi/8) < 0.42.
    k = Math.sqrt(pr) / 2 + 1 - 3.4 * Math.max(c.e, 0);
    k = k < 0 ? 0 : Math.min(k, MAX_HALVINGS) | 0;

    for (i = k; i--;) c = c.times(c).plus(1).sqrt().plus(c);

    r = t = new Ctor(1).div(c);
    t2 = t.times(t);

    // p is the number of digits of the next power of t that can affect r.
    while ((p = pr + t.e + t2.e + 1 - r.e) > 0) {
      Ctor.precision = p;
      t = t.times(finalise(new Ctor(t2), p, 1));
      n += 2;
      c = t.div(n);
      Ctor.precision = pr;
      r = n & 2 ? r.minus(c) : r.plus(c);
    }

    return r.times(mathpow(2, k));
  }


  /*
   * Return acosh(x), where x > 1. For use by `correctlyRound`.
   *
   * coth(acosh(x)/2) - 1 = sqrt((x + 1)/(x - 1)) - 1 = 2/(d + sqrt(d(d + 2)))    where d = x - 1
   *
   * d is calculated exactly, so that no digits are lost if x is close to 1, and then truncated to P
   * digits, where P is `Ctor.precision`. As all the values are positive, the relative error of the
   * argument of `arcoth` is then at most 5 units of 10^(1-P).
   * If 2 * x.e > P, then x^2 > 10^(P+1), and asinh(x) - acosh(x) < 1/x^2 < 10^-(P+1), which is
   * negligible as acosh(x) > 1, so use `arsinh`, which does not square x.
   */
  function arcosh(Ctor, x) {
    var d,
      pr = Ctor.precision;

    if (2 * x.e > pr) return arsinh(Ctor, x);

    external = false;
    d = x.minus(1);
    external = true;
    d = finalise(d, pr, 1);

    return arcoth(Ctor, new Ctor(2).div(d.plus(d.times(d.plus(2)).sqrt()))).times(2);
  }


  /*
   * Return the value a > 0 whose hyperbolic cotangent is 1 + d, where d > 0.
   * `Ctor.rounding` must be 1, and `Ctor.minE` and `Ctor.maxE` must be at their limits.
   *
   * coth(a/2) - 1 = d + sqrt(d(d + 2))    where d = coth(a) - 1
   * atanh(t) = t + t^3/3 + t^5/5 + ...    where t = tanh(a) = 1 / (1 + d)
   *
   * As `arccotangent`, but for the hyperbolic cotangent. Using coth(a) - 1 rather than coth(a) means
   * that no digits are lost when a is large, and all the values are positive.
   *
   * Error bound, for use by `correctlyRound`, where P is `Ctor.precision`:
   * The relative error, including that of `d` and of the doubling or quadrupling in `arcosh` and
   * `arsinh`, is less than (3k + 7m + 20) * 10^(1-P), where k is the number of halvings and m is the
   * number of terms.
   * In units of 10^(1-P): d has an error of at most 9, and each halving adds at most 3, as all its
   * values are positive. Neither the halvings nor the series magnify the error of d, as the relative
   * condition number of a halving is between 1/2 and 1, and that of a with respect to d is
   * 1/((d + 2)a), which is less than 1. 1 + d and t add at most 2, which the series magnifies by less
   * than 1.1, as t < 0.25.
   * Each term is calculated to the last digit of the sum, so it adds at most 7. As the terms are all
   * positive, the sum, unlike that in `arccotangent`, cannot lose a digit. The final multiplications
   * add at most 3.
   */
  function arcoth(Ctor, d) {
    var c, i, k, p, r, t, t2,
      n = 1,
      pr = Ctor.precision;

    // Estimate the optimum number of halvings, as in `arccotangent`. If d < 1, a < 1.16m + 1, where
    // m = -d.e, which may be large, so first halve it about log2(1.16m + 1) more times to make it less
    // than 1. As pr >= 10 there are at least two other halvings if d < 10, so t < tanh(0.25) < 0.25,
    // and if d >= 10 then t < 1/11. So there are fewer terms than in `arccotangent`.
    k = Math.sqrt(pr) / 2 + 1 - 3.4 * Math.max(d.e, 0);
    k = k < 0 ? 0 : Math.min(k, MAX_HALVINGS) | 0;
    if (d.e < 0) k += Math.log(1.16 * -d.e + 1) / Math.LN2 + 1 | 0;

    for (i = k; i--;) d = d.plus(d.times(d.plus(2)).sqrt());

    r = t = new Ctor(1).div(d.plus(1));
    t2 = t.times(t);

    // p is the number of digits of the next power of t that can affect r.
    while ((p = pr + t.e + t2.e + 1 - r.e) > 0) {
      Ctor.precision = p;
      t = t.times(finalise(new Ctor(t2), p, 1));
      n += 2;
      c = t.div(n);
      Ctor.precision = pr;
      r = r.plus(c);
    }

    // Multiply by 2^k in parts of at most 2^53, as k may be more than 53 (see `MAX_HALVINGS`).
    for (; k > 0; k -= 53) r = r.times(mathpow(2, Math.min(k, 53)));

    return r;
  }


  // Return asin(abs(x)), where 0 < abs(x) < 1. For use by `correctlyRound`.
  // cot(asin(x)) = sqrt(1 - x^2) / x
  function arcsine(Ctor, x) {
    var one = new Ctor(1);
    return arccotangent(Ctor, one.minus(x).times(one.plus(x)).sqrt().div(x.abs()));
  }


  // Return atan(abs(x)), where x is non-zero. For use by `correctlyRound`.
  // cot(atan(x)) = 1 / x
  function arctangent(Ctor, x) {
    return arccotangent(Ctor, new Ctor(1).div(x.abs()));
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
   * most 3 units of 10^(1-P) more than that of a, where P is `Ctor.precision`, which with the smaller
   * error of c is within the error bound in `arccotangent`. If abs(x/y) > 10^(P+1), a < 10^-(P+1) is
   * negligible, and it is not calculated, as arccotangent(c) would not end if 1/c^2 underflowed.
   *
   * Otherwise, if abs(x/y) or its square overflows, the cotangent of (pi - a)/2 becomes zero, and if
   * abs(x/y) underflows, cot(a) becomes zero, but the angle then differs by less than
   * 10^-(EXP_LIMIT/2), far beyond any working precision. `atan2` does not use this if x > 0 and abs(x/y)
   * is large enough to overflow.
   */
  function arctangent2(Ctor, x, y) {
    var pr = Ctor.precision,
      c = x.abs().div(y.abs());

    if (x.s > 0) return arccotangent(Ctor, c);

    if (pr <= PI_PRECISION) {
      return !c.d || c.e > pr ? getPi(Ctor, pr, 1) : getPi(Ctor, pr, 1).minus(arccotangent(Ctor, c));
    }

    return arccotangent(Ctor, new Ctor(1).div(c.times(c).plus(1).sqrt().plus(c))).times(2);
  }


  /*
   * Return asinh(abs(x)), where x is non-zero. For use by `correctlyRound` and `arcosh`.
   *
   * coth(asinh(x)/2) - 1 = (1 + sqrt(1 + x^2))/x - 1 = (1 + 1/(x + sqrt(x^2 + 1)))/x
   *
   * x is truncated to P digits, where P is `Ctor.precision`. As all the values are positive, the
   * relative error of the argument of `arcoth` is then at most 8 units of 10^(1-P).
   * If 2 * x.e > P, then x^2 > 10^(P+1), so sqrt(x^2 + 1) is x to within a relative 10^-(P+1)/2.
   * If x.e > 2P, then x > 10^(2P+1), and coth(asinh(x)/4) - 1 is 1/sqrt(x/2) to within a relative
   * 10^-P, so use that, as 1/x may underflow.
   */
  function arsinh(Ctor, x) {
    var y,
      pr = Ctor.precision;

    x = finalise(x.abs(), pr, 1);

    if (x.e > 2 * pr) return arcoth(Ctor, new Ctor(1).div(x.times(0.5).sqrt())).times(4);

    y = 2 * x.e > pr ? x : x.times(x).plus(1).sqrt();

    return arcoth(Ctor, new Ctor(1).div(x.plus(y)).plus(1).div(x)).times(2);
  }


  // Return atanh(abs(x)), where 0 < abs(x) < 1. For use by `correctlyRound`.
  // coth(atanh(x)) - 1 = (1 - x)/x
  // 1 - x is calculated exactly, so that no digits are lost if x is close to 1, so the relative error
  // of the argument of `arcoth` is at most 1 unit of 10^(1-P), where P is `Ctor.precision`.
  function artanh(Ctor, x) {
    var u;

    x = x.abs();
    external = false;
    u = new Ctor(1).minus(x);
    external = true;

    return arcoth(Ctor, u.div(x));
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

    k = x.cmp(y);

    // Equal or NaN?
    if (!k) return k;

    // Calculate the difference minus the tolerance. The sign of the result of `addAll` is always
    // exact, and here it must not be affected by the exponent limits.
    external = false;
    excess = addAll(Ctor, [k > 0 ? x : y, (k > 0 ? y : x).neg(), tolerance.neg()]);
    external = true;

    // `excess` is NaN if the difference and the tolerance are both infinite.
    return excess.lte(0) ? 0 : k;
  }


  function isArray(obj) {
    return Object.prototype.toString.call(obj) == '[object Array]';
  }


  /*
   * Return a new object with the properties of `DEFAULTS.format`, each with its value in `obj`, or
   * in `base` if it is undefined in `obj`. Throw if `obj`, or any of the values in it, is invalid.
   */
  function getFormat(base, obj) {
    var p, v,
      defaults = DEFAULTS.format,
      fmt = {};

    if (!obj || typeof obj != 'object' || isArray(obj)) {
      throw Error(invalidArgument + 'format: ' + obj);
    }

    for (p in defaults) {
      if (defaults.hasOwnProperty(p)) {
        v = obj[p];
        if (v === void 0) {
          v = base[p];
        } else if (typeof v != typeof defaults[p] ||
          typeof v == 'number' && (mathfloor(v) !== v || v < 0 || v > MAX_DIGITS)) {
          throw Error(invalidArgument + p + ': ' + v);
        }
        fmt[p] = v;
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
   * Return a new Decimal whose value is fn(Ctor, x, y, sd) with the sign `s`, correctly rounded to
   * `Ctor.precision` significant digits using rounding mode `Ctor.rounding`.
   * `fn` is `arccosine`, `arcsine`, `arctangent`, `arctangent2`, `arcosh`, `arsinh`, `artanh`,
   * `hyperbolicCosine`, `hyperbolicSine` or `hyperbolicTangent`, and returns the absolute value of
   * acos(x), asin(x), atan(x), atan2(y, x), acosh(x), asinh(x), atanh(x), cosh(x), sinh(x) or tanh(x),
   * or `fn` is the kernel of `P.pow` or `P.log`, which ignores the working precision set here and
   * calculates its result from `sd` instead, and returns undefined if the precision of `LN10` is
   * insufficient, in which case the global state is restored and an error is thrown.
   * `x`, and `y` if given, are finite and non-zero, and in the domain of the function. `fn` may
   * increase `Ctor.precision` and `Ctor.maxE`, which are set again or restored here, and must leave
   * `external` true.
   *
   * `isExact`, if given, is called when the result may be at or near a rounding boundary, with the
   * result rounded to sd + 1 significant digits, and returns true if that is the exact value. It is
   * used by `P.pow` and `P.log`, whose results, unlike those of the other functions, can be exact.
   * As the error is less than one unit in the 5th digit after sd, rounding to sd + 1 digits gives the
   * exact value if it has at most sd + 1 significant digits, including if it is on a rounding boundary,
   * which has at most pr + 1. Without the test, an exact value would make the check below repeat
   * forever: one on a boundary, and any other with up to sd digits, as its rounding digits are zeros.
   *
   * Calculate the result to pr + n significant digits plus guard digits, starting with n = 0, and check
   * the 5 digits from pr + n + 1, as `trig` does. See `trig` for why that is sufficient.
   * The error must be less than one unit in the last of those 5 digits. With sd = pr + n, and P the
   * working precision, that requires 3k + 7m + 75 < 10^(P-sd-6), from the error bounds in
   * `arccotangent` and `arcoth`, or 18.6k + 12.4 < 10^(P-sd-6), from those in `hyperbolicCosine`,
   * `hyperbolicSine` and `hyperbolicTangent`. P - sd - 6 is 2 plus the number of digits of sd, so the
   * right side is more than 100 * sd, and it is at least 1000. As k < 104 and m < 1.31P + 2 in the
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
    var r, range, sd, t,
      isInexact = true,
      n = 0,
      pr = Ctor.precision,
      rm = Ctor.rounding;

    // Intermediate values must not underflow or overflow.
    Ctor.rounding = 1;
    range = setRange(Ctor);

    for (;;) {
      sd = pr + n;
      Ctor.precision = sd + 8 + (sd + '').length;
      r = fn(Ctor, x, y, sd);

      // After the first check only a run of zeros or nines matters, so pass 1 as the rounding mode.
      if (!r || !checkRoundingDigits(r.d, sd, n ? 1 : rm)) break;

      if (isExact) {

        // Round without applying the exponent range, which the result may be just beyond.
        external = false;
        t = finalise(new Ctor(r), sd + 1, 4);
        external = true;

        if (isExact(t)) {
          r = t;
          isInexact = false;
          break;
        }
      }

      // Usually a few more digits are enough. If not, the argument is close to one that has a short
      // result, and the run of zeros or nines is not usually longer than the number of digits of x and y.
      n += n ? x.sd() + (y ? y.sd() : 0) + 10 : 10;
    }

    Ctor.precision = pr;
    Ctor.rounding = rm;
    setRange(Ctor, range);

    if (!r) throw Error(precisionLimitExceeded);

    // Set the sign before rounding.
    r.s = s;

    return finalise(r, pr, rm, isInexact);
  }


  /*
   * cos(x) = 1 - x^2/2! + x^4/4! - ...
   * |x| < pi/2
   *
   * Error bound, for use by `trig`, where P is `Ctor.precision` on entry:
   * The absolute error is less than (1.8 * 1.6^k + 28 * 10^-k) * 10^-P, which is at most
   * 3321 * 10^-P as k <= 16.
   * The scale factor 1/4^k is exact, and the scaling and the Taylor series contribute less than
   * 28 * 10^-k * 10^-P to the final error, as |x| < pi/2.
   * Each reverse step f(c) = 8(c^4 - c^2) + 1 multiplies the existing error by up to
   * f'(c) = 32c^3 - 16c <= 16, and adds truncation errors totalling less than 26 * 10^-(P+k), as each
   * truncated value is less than 1 in magnitude and is used with a factor of at most 8.
   * Over k steps that totals less than 26/15 * 16^k * 10^-(P+k).
   */
  function cosine(Ctor, x) {
    var k, len, y;

    if (x.isZero()) return x;

    // Argument reduction: cos(4x) = 8*(cos^4(x) - cos^2(x)) + 1
    // i.e. cos(x) = 8*(cos^4(x/4) - cos^2(x/4)) + 1

    // Estimate the optimum number of times to use the argument reduction.
    len = x.d.length;
    if (len < 32) {
      k = Math.ceil(len / 3);
      y = (1 / tinyPow(4, k)).toString();
    } else {
      k = 16;
      y = '2.3283064365386962890625e-10';
    }

    Ctor.precision += k;

    x = taylorSeries(Ctor, 1, x.times(y), new Ctor(1));

    // Reverse argument reduction
    for (var i = k; i--;) {
      var cos2x = x.times(x);
      x = cos2x.times(cos2x).minus(cos2x).times(8).plus(1);
    }

    Ctor.precision -= k;

    return x;
  }


  /*
   * Perform division in the specified base.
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

    return function (x, y, pr, rm, dp, base) {
      var cmp, e, i, k, logBase, more, prod, prodL, q, qd, rem, remL, rem0, sd, t, xi, xL, yd0,
        yL, yz,
        Ctor = x.constructor,
        sign = x.s == y.s ? 1 : -1,
        xd = x.d,
        yd = y.d;

      // Either NaN, Infinity or 0?
      if (!xd || !xd[0] || !yd || !yd[0]) {

        return new Ctor(// Return NaN if either NaN, or both Infinity or 0.
          !x.s || !y.s || (xd ? yd && xd[0] == yd[0] : !yd) ? NaN :

          // Return ±0 if x is 0 or y is ±Infinity, or return ±Infinity as y is 0.
          xd && xd[0] == 0 || !yd ? sign * 0 : sign / 0);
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
      q = new Ctor(sign);
      qd = q.d = [];

      // Result exponent may be one less than e.
      // The digit array of a Decimal from toStringBinary may have trailing zeros.
      for (i = 0; yd[i] == (xd[i] || 0); i++);

      if (yd[i] > (xd[i] || 0)) e--;

      if (pr == null) {
        sd = pr = Ctor.precision;
        rm = Ctor.rounding;
      } else if (dp) {
        sd = pr + (x.e - y.e) + 1;
      } else {
        sd = pr;
      }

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

        finalise(q, dp ? pr + q.e + 1 : pr, rm, more);
      }

      return q;
    };
  })();


  /*
   * Return [c, u, v], where `c` is a string of the digits of a positive integer not divisible by 2
   * or 5, and `u` and `v` are integers of type number, such that the finite, non-zero Decimal `x` is
   * +-c * 2^u * 5^v. `external` must be false.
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
      Ctor = x.constructor,
      str = digitsToString(x.d),
      u = x.e + 1 - str.length,
      v = u;

    n = str.charAt(str.length - 1);
    if (n == 5 || n % 2 == 0) {
      f = n == 5 ? 5 : 2;
      x = new Ctor(str);

      do {
        d = x.d;
        k = d.length;
        n = d[k - 1] + (k > 1 ? d[k - 2] * BASE : 0) + (k > 2 ? d[k - 3] % 10 * BASE * BASE : 0);
        for (m = 0; m < 15 && n % f == 0; m++) n /= f;
        x = x.times(new Ctor(mathpow(10 / f, m) + 'e-' + m));
        if (f == 2) u += m;
        else v += m;
      } while (m == 15);

      str = digitsToString(x.d);
    }

    return [str, u, v];
  }


  /*
   * Round `x` to `sd` significant digits using rounding mode `rm`.
   * Check for over/under-flow.
   */
   function finalise(x, sd, rm, isTruncated) {
    var digits, i, j, k, rd, roundUp, w, xd, xdi,
      Ctor = x.constructor;

    // Don't round if sd is null or undefined.
    out: if (sd != null) {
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

            // Needed by `naturalExponential`, `naturalLogarithm` and `squareRoot`.
            for (; k++ <= xdi;) xd.push(0);
            w = rd = 0;
            digits = 1;
            i %= LOG_BASE;
            j = i - LOG_BASE + 1;
          } else {
            break out;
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
    }

    if (external) {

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
    }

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
      pr = Ctor.precision;

    if ((k == 1 ? pr : pr + 4) > PI_PRECISION) throw Error(precisionLimitExceeded);

    // Multiply exactly, so that the result is only rounded once, after its sign has been set.
    external = false;
    r = new Ctor(PI).times(k);
    external = true;
    r.s = s;

    return finalise(r, pr, Ctor.rounding, true);
  }


  // Calculate the base 10 exponent from the base 1e7 exponent.
  function getBase10Exponent(digits, e) {
    var w = digits[0];

    // Add the number of digits of the first word of the digits array.
    for ( e *= LOG_BASE; w >= 10; w /= 10) e++;
    return e;
  }


  // Return ln(10) truncated to `sd` significant digits, or throw if `sd` exceeds its precision.
  // Copy only the words of `LN10` needed for the sd digits and the rounding digit (its first word,
  // the units, is one digit). As it is between 1 and 10, its exponent is 0, as is that of 1.
  function getLn10(Ctor, sd, pr) {
    var x;

    if (sd > LN10_PRECISION) {

      // Reset global state in case the exception is caught.
      external = true;
      if (pr) Ctor.precision = pr;
      throw Error(precisionLimitExceeded);
    }

    x = new Ctor(1);
    x.d = LN10.d.slice(0, Math.ceil(sd / LOG_BASE) + 1);

    return finalise(x, sd, 1, true);
  }


  // Return the number of extra digits to use when `trig` needs to recalculate a result as its rounding
  // digits are all zeros or nines, etc.
  // Such a run of digits occurs when `x` is close to an argument that has a short result, e.g.
  // sin(pi/6) = 0.5, and it is not usually longer than the number of digits of `x`.
  // `sd` is the working precision set by `toLessThanHalfPi` for the last calculation. The number is
  // limited so that the recalculation does not exceed the precision of pi.
  function getExtraDigits(x, sd) {
    return Math.min(x.sd() + 10, PI_PRECISION - Math.max(x.e, 0) - sd);
  }


  // Return pi rounded to `sd` significant digits using rounding mode `rm`, or throw if `sd` exceeds
  // its precision. As in `getLn10`, copy only the words of `PI` that are needed.
  function getPi(Ctor, sd, rm) {
    var x;

    if (sd > PI_PRECISION) throw Error(precisionLimitExceeded);

    x = new Ctor(1);
    x.d = PI.d.slice(0, Math.ceil(sd / LOG_BASE) + 1);

    return finalise(x, sd, rm, true);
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
  // x/2 is exact with `external` false. The relative error of cosh(x) is less than twice that of s
  // plus 3 units of 10^(1-P), as all the values are positive and the condition number 4s^2/(1 + 2s^2)
  // is less than 2. So it is less than (18.6k + 12.4) * 10^(1-P), from the error bound in
  // `hyperbolicSine`.
  function hyperbolicCosine(Ctor, x) {
    var s;

    external = false;
    x = x.times(0.5);
    external = true;
    s = hyperbolicSine(Ctor, x);

    return s.times(s).times(2).plus(1);
  }


  /*
   * Return sinh(abs(x)), where x is non-zero and abs(x) is at most the bound in `P.sinh`. For use by
   * `correctlyRound`, `hyperbolicCosine` and `hyperbolicTangent`.
   * `Ctor.rounding` must be 1, and `Ctor.minE` and `Ctor.maxE` must be at their limits. Increases
   * `Ctor.precision` by max(0, x.e + 1). Sets `Ctor.maxE` to EXP_LIMIT + 6, as abs(x) is less than
   * (maxE + 4) * ln(10) + 6, so sinh(x) and cosh(x) are less than 10^(maxE + 7). Exponent arithmetic is
   * still exact, as EXP_LIMIT + 6 is far below 2^53.
   *
   * sinh(x) = x + x^3/3! + x^5/5! + x^7/7! + ...
   * sinh(5a) = sinh(a)(5 + sinh^2(a)(20 + 16sinh^2(a)))
   *
   * x is truncated to W digits, the new precision, and divided exactly by 5^k. k is at least
   * log5(x) - 1, so the reduced argument a is at most about 5.
   *
   * Error bound, for use by `correctlyRound`, where P is `Ctor.precision` on entry:
   * The relative error is less than (9.3k + 4.7) * 10^(1-P), and less than (7k + 3.5) * 10^(1-P)
   * after it is divided by cosh^2(x), as in `hyperbolicTangent`.
   * In units of 10^(1-W): truncating x adds 1. The Taylor series adds less than 2.5, as its terms are
   * all positive, the term in a^(2j+1) is truncated j times, and the mean of j weighted by the terms
   * is (a/tanh(a) - 1)/2 < 2. Each reverse step adds at most 7, as all its values are positive.
   * A reverse step multiplies the relative error by 5tanh(a)/tanh(5a), and the last j steps together
   * by 5^j * tanh(x/5^j)/tanh(x), which is less than x/tanh(x), the condition number of sinh. So the
   * relative error is less than (7k + 3.5) * x/tanh(x) * 10^(1-W).
   * If x < 1, then W = P and x/tanh(x) < 1.32, and otherwise x/tanh(x) < x + 1 < 1.1 * 10^(W-P).
   * x/(tanh(x)cosh^2(x)) = 2x/sinh(2x) < 1. Products of errors are negligible, as 10^(1-P) <= 10^-9.
   * k <= 39, as the estimate is at most 16, and x < 2.1e16 < 5^24.
   */
  function hyperbolicSine(Ctor, x) {
    var k, s2, w;

    Ctor.precision = w = Ctor.precision + Math.max(0, x.e + 1);
    Ctor.maxE = EXP_LIMIT + 6;
    x = finalise(x.abs(), w, 1);

    // Estimate the optimum number of times to use the argument reduction, as in `sine`, and if x > 5
    // add ceil(log5(x)) - 1, to reduce it to at most about 5, above which the Taylor series is slower.
    k = x.d.length < 3 ? 0 : Math.min(16, 1.4 * Math.sqrt(x.d.length)) | 0;
    if (x.e >= 0) k += Math.max(0, Math.ceil(Math.log(x.toNumber()) / Math.log(5)) - 1);

    // x/5^k = x * 2^k * 10^-k, which is exact with `external` false, as 2^k <= 2^39.
    if (k) {
      external = false;
      x = x.times(mathpow(2, k)).times('1e-' + k);
      external = true;
    }

    x = taylorSeries(Ctor, 2, x, x, true);

    // Reverse argument reduction.
    for (; k--;) {
      s2 = x.times(x);
      x = x.times(s2.times(s2.times(16).plus(20)).plus(5));
    }

    return x;
  }


  // Return tanh(abs(x)), where x is non-zero, not tiny, and abs(x) is at most the bound in `P.tanh`.
  // For use by `correctlyRound`.
  // tanh(x) = s/sqrt(1 + s^2)    where s = sinh(x)
  // As tanh(x) has a condition number of 1/(1 + s^2) = 1/cosh^2(x) with respect to s, its relative error
  // is less than that of s divided by cosh^2(x), plus 3 units of 10^(1-P) for the square, the square root
  // and the division. So it is less than (7k + 6.5) * 10^(1-P), from the error bound in
  // `hyperbolicSine`.
  function hyperbolicTangent(Ctor, x) {
    var s = hyperbolicSine(Ctor, x);
    return s.div(s.times(s).plus(1).sqrt());
  }


  /*
   * Return a new Decimal whose value is the value of Decimal `x` to the power `n`, where `n` is a
   * non-negative integer of type number, calculated to at least `pr` significant digits plus 21
   * guard digits. Set `intPowTruncated` to true if any value was truncated, otherwise to false,
   * in which case the result is exact.
   *
   * Implements 'exponentiation by squaring'. Called by `pow`, `parseNonDecimal`, `rootn` and
   * `isIntPow`.
   *
   * Error bound, for use by `pow`:
   * Each value is truncated to k = ceil(pr/7 + 4) words, which is at least 7(k - 1) + 1 >= pr + 22
   * digits, so with a relative error less than t = 10^-(pr+21). Squaring doubles the relative
   * error, so x^(2^j) has a relative error less than (2^j - 1)t, and multiplying it into r adds
   * less than t, so the relative error of the result is less than n*t (products of errors are
   * negligible). As n <= 2^53 < 10^16, that is less than 10^-(pr+5), i.e. less than one unit in
   * the 5th digit after the first pr digits.
   */
  function intPow(Ctor, x, n, pr) {
    var r = new Ctor(1),

      // Max n of 9007199254740991 takes 53 loop iterations.
      k = Math.ceil(pr / LOG_BASE + 4);

    external = false;
    intPowTruncated = false;

    for (;;) {
      if (n % 2) {
        r = r.times(x);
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
      x = x.times(x);
      if (truncate(x.d, k)) intPowTruncated = true;
    }

    external = true;

    return r;
  }


  /*
   * Return true if `a`^`y` is exactly `t`, otherwise return false, where `a` and `t` are finite,
   * positive Decimals, `a` is not 1, and `y` is a finite, non-zero Decimal.
   *
   * Called by `pow` and `log` when a result may be at or near a rounding boundary: by `pow` with `t`
   * a candidate result, and by `log` with `y` a candidate result and `t` its argument. See
   * `correctlyRound`. Set the global state it uses, and restore it.
   *
   * Write a and t as c * 2^u * 5^v, with c an integer not divisible by 2 or 5, and y = p/q in lowest
   * terms, so q = 2^i * 5^j. Then a^y = t if and only if q*u_t = p*u_a, q*v_t = p*v_a and
   * c_t^q = c_a^p. As gcd(p, q) = 1, the first two require q to divide u_a and v_a, so q is less than
   * 2^53 (a is not 1), and then u_t = p*(u_a/q) and v_t = p*(v_a/q). If c_a is 1, the third requires
   * c_t to be 1. Otherwise, as the prime factors of c_a are at least 3, it requires p > 0,
   * q <= log3(c_a), q*log10(c_t) = p*log10(c_a), and c_a = s^q and c_t = s^p for some integer s.
   *
   * p and q are computed as numbers: q exactly when less than 2^53, and p exactly when less than 2^53
   * in magnitude, otherwise as a larger number or as Infinity. As abs(u_t) and abs(v_t) are less than
   * 2^53, a product with p in it that is not exact cannot equal them.
   */
  function isExactPower(Ctor, a, y, t) {
    var la, lt, p, q, s, w,
      ext = external,
      pr = Ctor.precision,
      r = false;

    external = false;
    w = factorTwosAndFives(y);
    p = y.s * w[0] * mathpow(2, Math.max(0, w[1])) * mathpow(5, Math.max(0, w[2]));
    q = mathpow(2, Math.max(0, -w[1])) * mathpow(5, Math.max(0, -w[2]));
    a = factorTwosAndFives(a);
    la = a[0].length;

    // log10(3) > 0.477.
    if (q < MAX_SAFE_INTEGER && a[1] % q == 0 && a[2] % q == 0 &&
      (a[0] == '1' || p > 0 && q * 0.477 < la)) {
      t = factorTwosAndFives(t);
      lt = t[0].length;
      w = a[1] / q;

      if ((w ? p * w === t[1] : !t[1]) && ((w = a[2] / q) ? p * w === t[2] : !t[2])) {
        if (a[0] == '1') {
          r = t[0] == '1';

        // 10^(la - 1) <= c_a < 10^la and 10^(lt - 1) <= c_t < 10^lt, so a q*log10(c_t) equal to
        // p*log10(c_a) requires these. If la is 1, c_a is at least 3. They also bound p.
        } else if (q * (lt - 1) < p * la && p * Math.max(la - 1, 0.477) < q * lt) {
          if (q == 1) {
            s = new Ctor(a[0]);
          } else {

            // s is c_a^(1/q) rounded to an integer, which has at most la/q + 1 digits, so 3 more
            // digits are ample. It is only a candidate, so how it is rounded does not matter.
            // `root` does not depend on the precision of `LN10`, unlike `naturalLogarithm`, so an
            // exact result is found at any precision, even if the result itself does not need `LN10`.
            Ctor.precision = Math.ceil(la / q) + 3;
            s = root(new Ctor(a[0]), q);
            external = false;
            s = finalise(s, s.e + 1, 4);
            if (!isIntPow(s, q, a[0])) s = 0;
          }

          r = !!s && isIntPow(s, p, t[0]);
        }
      }
    }

    external = ext;
    Ctor.precision = pr;

    return r;
  }


  // Return true if the positive integer Decimal `x` to the power `n`, a positive integer of type
  // number, is the integer whose digits are the string `str`, which does not end in zero, otherwise
  // return false. If x^n is truncated, it has more digits than `str`.
  function isIntPow(x, n, str) {
    var r = intPow(x.constructor, x, n, str.length);
    external = false;
    return !intPowTruncated && r.e + 1 == str.length && digitsToString(r.d) == str;
  }


  function isOdd(n) {
    // The units word may be an implicit zero.
    return n.d[mathfloor(n.e / LOG_BASE)] & 1;
  }


  /*
   * Handle `max` (`n` is -1) and `min` (`n` is 1).
   */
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
   * Return a new Decimal whose value is the natural exponential of `x` rounded to `sd` significant
   * digits.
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
   *  exp(Infinity)  = Infinity
   *  exp(-Infinity) = 0
   *  exp(NaN)       = NaN
   *  exp(±0)        = 1
   *
   *  exp(x) is non-terminating for any finite, non-zero x.
   *
   *  The result will always be correctly rounded.
   *
   * Error bound, for use by `pow`, when `sd` is given:
   * The relative error is less than 1.07 * 10^-(sd+4), and the error is less than 1.12 units in the
   * 5th digit after the first sd digits (u5).
   * With `external` false, the reduction and the additions are exact, and other values are truncated
   * to W = sd + g digits, where g = floor(0.602k + 5), each with a relative error less than
   * u = 10^(1-W).
   * If k = 0, abs(x) < 0.1, so S = exp(x) is in (0.905, 1.106). The truncation of the terms adds less
   * than 0.12 * 10^-W. The discarded term is less than one unit in the Wth digit of the sum, which is
   * 10^(1-W) if S >= 1 and 10^-W if S < 1, and the rest of the tail is less than 0.035 times it if
   * x > 0, and of the opposite sign if x < 0. (The first term is not discarded, as `pow` sends a tiny
   * x to `1 + r` instead.) As W = sd + 5, the error is less than 1.05 u5 if S >= 1, where the first
   * digit is in the units place, and less than 1.12 u5 if S < 1, where it is in the tenths place.
   * If k > 0, each of the k squarings doubles the relative error and adds less than u, so the
   * relative error is less than 2.05 * 2^k * u, which, as k >= 5, is less than 0.066 * 10^-(sd+4),
   * i.e. less than 0.66 u5.
   *
   */
  function naturalExponential(x, sd) {
    var denominator, guard, j, pow, sum, t, wpr,
      rep = 0,
      i = 0,
      k = 0,
      Ctor = x.constructor,
      rm = Ctor.rounding,
      pr = Ctor.precision;

    // 0/NaN/Infinity?
    if (!x.d || !x.d[0] || x.e > 17) {

      return new Ctor(x.d
        ? !x.d[0] ? 1 : x.s < 0 ? 0 : 1 / 0
        : x.s ? x.s < 0 ? 0 : x : 0 / 0);
    }

    if (sd == null) {

      // If |x| < 10^-(pr + 2) there is no rounding boundary between 1 + x and exp(x), so return
      // 1 + x rounded. Otherwise, as the result for a tiny x has a long run of zeros or nines after
      // its first digit, getting past it would need a precision of about -x.e digits.
      // Use x itself rather than a copy, as copying an x created before minE was raised could make
      // it zero.
      if (x.e < -pr - 2) return x.plus(1);
      external = false;
      wpr = pr;
    } else {
      wpr = sd;
    }

    t = new Ctor(0.03125);

    // while abs(x) >= 0.1
    while (x.e > -2) {

      // x = x / 2^5
      x = x.times(t);
      k += 5;
    }

    // Use 2 * log10(2^k) + 5 (empirically derived) to estimate the increase in precision
    // necessary to ensure the first 4 rounding digits are correct.
    guard = Math.log(mathpow(2, k)) * LOG10_E * 2 + 5 | 0;
    wpr += guard;
    denominator = pow = sum = new Ctor(1);
    Ctor.precision = wpr;

    for (;;) {
      pow = finalise(pow.times(x), wpr, 1);
      denominator = denominator.times(++i);
      t = sum.plus(divide(pow, denominator, wpr, 1));

      if (digitsToString(t.d).slice(0, wpr) === digitsToString(sum.d).slice(0, wpr)) {
        j = k;
        while (j--) sum = finalise(sum.times(sum), wpr, 1);

        // Check to see if the first 4 rounding digits are [49]999, or, after a repeat, whether the
        // rounding digits are still a run of nines or zeros.
        // If so, repeat the summation with a higher precision, otherwise
        // e.g. with precision: 18, rounding: 1
        // exp(18.404272462595034083567793919843761) = 98372560.1229999999 (should be 98372560.123)
        // As x is not zero the result is non-terminating, so it is never exactly at a rounding
        // boundary and the repeats will end.
        // `wpr - guard` is the index of first rounding digit.
        if (sd == null) {

          if (checkRoundingDigits(sum.d, wpr - guard, rm, rep)) {
            Ctor.precision = wpr += 10;
            denominator = pow = t = new Ctor(1);
            i = 0;
            rep++;
          } else {
            return finalise(sum, Ctor.precision = pr, rm, external = true);
          }
        } else {
          Ctor.precision = pr;
          return sum;
        }
      }

      sum = t;
    }
  }


  /*
   * Return a new Decimal whose value is the natural logarithm of `x` rounded to `sd` significant
   * digits.
   *
   *  ln(-n)        = NaN
   *  ln(0)         = -Infinity
   *  ln(-0)        = -Infinity
   *  ln(1)         = 0
   *  ln(Infinity)  = Infinity
   *  ln(-Infinity) = NaN
   *  ln(NaN)       = NaN
   *
   *  ln(n) (n != 1) is non-terminating.
   *
   * If `sd` is given and `noThrow` is truthy, return undefined, rather than throw, if the precision
   * of `LN10` is insufficient.
   *
   * Error bound, for use by `pow` and `log`, when `sd` is given:
   * The result has W = sd + 10 significant digits, and a relative error less than 3.2 * 10^(1-W),
   * which `pow` and `log` round up to 5 * 10^(1-W).
   * With `external` false, multiplication and addition are exact, so the argument reduction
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
  function naturalLogarithm(y, sd, noThrow) {
    var c, c0, denominator, e, numerator, sum, t, wpr, x1, x2,
      rep = 0,
      n = 1,
      guard = 10,
      x = y,
      xd = x.d,
      Ctor = x.constructor,
      rm = Ctor.rounding,
      pr = Ctor.precision;

    // Is x negative or Infinity, NaN, 0 or 1?
    if (x.s < 0 || !xd || !xd[0] || !x.e && xd[0] == 1 && xd.length == 1) {
      return new Ctor(xd && !xd[0] ? -1 / 0 : x.s != 1 ? NaN : xd ? 0 : x);
    }

    if (sd == null) {
      external = false;
      wpr = pr;
    } else {
      wpr = sd;
    }

    Ctor.precision = wpr += guard;
    c = digitsToString(xd);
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
        x = x.times(y);
        c = digitsToString(x.d);
        c0 = c.charAt(0);
        n++;
      }

      e = x.e;

      if (c0 > 1) {
        x = new Ctor('0.' + c);
        e++;
      } else {
        x = new Ctor(c0 + '.' + c.slice(1));
      }
    } else {

      // The argument reduction method above may result in overflow if the argument y is a massive
      // number with exponent >= 1500000000000000 (9e15 / 6 = 1.5e15), so instead recall this
      // function using ln(x*10^e) = ln(x) + e*ln(10).
      if (noThrow && wpr + 2 > LN10_PRECISION) {
        Ctor.precision = pr;
        return;
      }

      t = getLn10(Ctor, wpr + 2, pr).times(e + '');
      x = naturalLogarithm(new Ctor(c0 + '.' + c.slice(1)), wpr - guard).plus(t);
      Ctor.precision = pr;

      return sd == null ? finalise(x, pr, rm, external = true) : x;
    }

    // If ln(10) is needed below to more digits than are available, throw now rather than after
    // summing the series.
    if (e !== 0 && wpr + 2 > LN10_PRECISION) {
      if (noThrow) {
        Ctor.precision = pr;
        return;
      }

      getLn10(Ctor, wpr + 2, pr);
    }

    // x1 is x reduced to a value near 1.
    x1 = x;

    // Taylor series.
    // ln(y) = ln((1 + x)/(1 - x)) = 2(x + x^3/3 + x^5/5 + x^7/7 + ...)
    // where x = (y - 1)/(y + 1)    (|x| < 1)
    sum = numerator = x = divide(x.minus(1), x.plus(1), wpr, 1);
    x2 = finalise(x.times(x), wpr, 1);
    denominator = 3;

    for (;;) {
      numerator = finalise(numerator.times(x2), wpr, 1);
      t = sum.plus(divide(numerator, new Ctor(denominator), wpr, 1));

      if (digitsToString(t.d).slice(0, wpr) === digitsToString(sum.d).slice(0, wpr)) {
        sum = sum.times(2);

        // Reverse the argument reduction. Check that e is not 0 because, besides preventing an
        // unnecessary calculation, -0 + 0 = +0 and to ensure correct rounding -0 needs to stay -0.
        if (e !== 0) sum = sum.plus(getLn10(Ctor, wpr + 2, pr).times(e + ''));
        sum = divide(sum, new Ctor(n), wpr, 1);

        // Is rm > 3 and the first 4 rounding digits 4999, or rm < 4 (or the summation has
        // been repeated previously) and the first 4 rounding digits 9999?
        // If so, restart the summation with a higher precision, otherwise
        // e.g. with precision: 12, rounding: 1
        // ln(135520028.6126091714265381533) = 18.7246299999 when it should be 18.72463.
        // `wpr - guard` is the index of first rounding digit.
        if (sd == null) {
          if (checkRoundingDigits(sum.d, wpr - guard, rm, rep)) {
            Ctor.precision = wpr += guard;
            t = numerator = x = divide(x1.minus(1), x1.plus(1), wpr, 1);
            x2 = finalise(x.times(x), wpr, 1);
            denominator = rep = 1;
          } else {
            return finalise(sum, Ctor.precision = pr, rm, external = true);
          }
        } else {
          Ctor.precision = pr;
          return sum;
        }
      }

      sum = t;
      denominator += 2;
    }
  }


  // ±Infinity, NaN.
  function nonFiniteToString(x) {
    // Unsigned.
    return String(x.s * x.s / 0);
  }


  /*
   * Parse the value of a new Decimal `x` from string `str`.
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
   * Set the digits and exponent of a new Decimal `x` from `str`, a string of decimal digits with no
   * sign, decimal point or exponent, whose value is 0.`str` * 10^`e`. `i` is the number of leading
   * zeros of `str`.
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

      if (external) {

        // Overflow?
        if (x.e > x.constructor.maxE) {

          // Infinity.
          x.d = null;
          x.e = NaN;

        // Underflow?
        } else if (x.e < x.constructor.minE) {

          // Zero.
          x.e = 0;
          x.d = [0];
          // x.constructor.underflow = true;
        } // else x.constructor.underflow = false;
      }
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
    var base, bits, d, ext, five, i, k, maxExact, nd,
      p, pow, prod, pr, s, t, truncated, xd, xe,
      fractionLength = 0,
      sign = x.s,
      Ctor = x.constructor,
      sd = Ctor.precision,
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
      p = +v.slice(i + 1);
      v = v.slice(2, i);
      if (p < -MAX_SAFE_INTEGER || p > MAX_SAFE_INTEGER) {
        return;
      }
    } else {
      p = 0;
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

    d = p + (v.length - t - fractionLength) * bits;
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

    x.e = getBase10Exponent(xd, xe);
    x.d = xd;
    truncated = false;
    ext = external;

    // The value is now `x` multiplied by a power of two. If the exact result would have no more
    // than `sd` significant digits, compute it exactly, otherwise compute the first `sd + 1` digits
    // (and sufficient guard digits) and round once.
    if (d) {
      external = false;
      nd = getPrecision(xd);

      if (d > 0) {

        // The exact result is an integer.
        // The number of trailing zeros of `x * 2^d` is at most the number of factors of 5 of `x`.
        // If `d` is large enough, the exact result has more than `sd + 1` digits.
        maxExact = mathfloor((sd + 2 + 3.34 * nd) / LOG10_2);

        if (d > maxExact) {
          pr = sd + 4 * nd + 40;
          truncated = true;
        } else {
          pr = mathfloor(d * LOG10_2) + 3;
        }

        pow = intPow(Ctor, new Ctor(2), d, pr);
        external = false;
        x = x.times(pow);
      } else {

        // x * 2^-k = x * 5^k * 10^-k, which is exact when computed with enough digits.
        // The number of trailing zeros of `x * 5^k` is at most the number of factors of 2 of `x`.
        k = -d;
        maxExact = mathfloor((sd + 2 + 3.34 * nd) / LOG10_5);

        if (k > maxExact) {
          pr = sd + 4 * nd + 40;
          truncated = true;
        } else {
          pr = mathfloor(k * LOG10_5) + 3;
        }

        five = intPow(Ctor, new Ctor(5), k, pr);
        external = false;
        prod = x.times(five);
        s = digitsToString(prod.d);
        x = new Ctor(s + 'e' + (prod.e + 1 - s.length - k));
        x.s = sign;
      }
    }

    external = true;
    x = finalise(x, sd, rm, truncated);
    external = ext;

    return x;
  }


  /*
   * Return a new Decimal whose value is the nth root of `x`, rounded to `precision` significant
   * digits using rounding mode `rounding`.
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
  function root(x, n) {
    var c, e, i, isInexact, k, r, t,
      Ctor = x.constructor,
      pr = Ctor.precision,
      rm = Ctor.rounding,
      s = x.s,
      d = x.d,
      guard = (n + '').length + 1,
      sds = [];

    external = false;

    x = new Ctor(x);
    x.s = 1;

    // Initial estimate, correct to at least 14 significant digits.
    // It is found from the exponent and leading digits of x, so it can't overflow or underflow.
    // k is log10 of the significand of x.
    k = Math.log(d[0] + (d[1] || 0) / BASE + (d[2] || 0) / BASE / BASE) * LOG10_E -
      (d[0] + '').length + 1;
    e = mathfloor(x.e / n);
    r = new Ctor(mathpow(10, (x.e - e * n + k) / n) + 'e' + e);

    // Work back from the number of digits required to the number of digits of the estimate.
    for (k = pr + 5; k > 14; k = Math.ceil((k + guard) / 2)) sds.push(k);

    for (k = 14, i = sds.length; i--;) {

      // Remove the incorrect digits of r, as fewer digits make the division faster.
      t = finalise(r, k + 2, 1);
      k = sds[i];
      r = n == 2 ? t : n == 3 ? t.times(t) : intPow(Ctor, t, n - 1, k + guard);

      // intPow leaves external true.
      external = false;
      r = divide(x, r, k + guard + 2, 1);
      r = n == 2
        ? t.plus(r).times(0.5)
        : divide(t.times(n - 1).plus(r), new Ctor(n), k + 3, 1);
    }

    // Get the first four rounding digits. The fourth may be in error by 1.
    k = digitsToString(r.d).slice(pr, pr + 4);
    k += getZeroString(4 - k.length);
    isInexact = true;

    // If they are within 1 of 0000 or 5000 the root is at or near a rounding boundary, c.
    // Find which side of the boundary it is on, if either, by comparing c^n with x.
    if ((+k + 1) % 5000 < 3) {
      c = finalise(r, pr + 1, 4);

      // The maximum number of digits of c^n, which may be far too many to calculate if n is large.
      // Fewer are usually enough, so start with k digits and double k until the difference between
      // c^n and x is greater than the possible error in c^n, or until c^n is exact.
      i = n * getPrecision(c.d);

      for (k = pr + 10;; k *= 2) {
        if (k > i) k = i;
        t = intPow(Ctor, c, n, k);
        external = false;
        t = t.minus(x);
        if (k == i || t.d[0] && t.e > x.e - k) break;
      }

      // Is the root equal to c, just below c, or just above c?
      isInexact = !!t.d[0];
      r = isInexact && t.s > 0 ? c.minus(new Ctor('1e' + (c.e - pr - 3))) : c;
    }

    external = true;
    r.s = s;

    return finalise(r, pr, rm, isInexact);
  }


  // Set the exponent range of `Ctor`, [minE, maxE], to `range`, or if `range` is undefined to the
  // widest range, so that intermediate values do not overflow or underflow.
  // Return the previous range.
  function setRange(Ctor, range) {
    var previous = [Ctor.minE, Ctor.maxE];
    range = range || [-EXP_LIMIT, EXP_LIMIT];
    Ctor.minE = range[0];
    Ctor.maxE = range[1];
    return previous;
  }


  /*
   * sin(x) = x - x^3/3! + x^5/5! - ...
   * |x| < pi/2
   *
   * Error bound, for use by `trig`, where P is `Ctor.precision`:
   * The relative error is less than (3.7k + 1.3) * 10^(1-P), which is at most 605 * 10^-P as
   * k <= 16.
   * The scale factor 1/5^k is exact, and the scaling and the Taylor series add less than
   * 1.3 * 10^(1-P).
   * The reverse steps do not amplify the relative error, as s * g'(s) / g(s) = 5 tan(a) / tan(5a) <= 1
   * where s = sin(a), g(s) = sin(5a) and 5a <= pi/2, and each step adds truncation errors totalling
   * less than 3.7 * 10^(1-P).
   */
  function sine(Ctor, x) {
    var k,
      len = x.d.length;

    if (len < 3) {
      return x.isZero() ? x : taylorSeries(Ctor, 2, x, x);
    }

    // Argument reduction: sin(5x) = 16*sin^5(x) - 20*sin^3(x) + 5*sin(x)
    // i.e. sin(x) = 16*sin^5(x/5) - 20*sin^3(x/5) + 5*sin(x/5)
    // and  sin(x) = sin(x/5)(5 + sin^2(x/5)(16sin^2(x/5) - 20))

    // Estimate the optimum number of times to use the argument reduction.
    k = 1.4 * Math.sqrt(len);
    k = k > 16 ? 16 : k | 0;

    x = x.times(1 / tinyPow(5, k));
    x = taylorSeries(Ctor, 2, x, x);

    // Reverse argument reduction
    var sin2_x,
      d5 = new Ctor(5),
      d16 = new Ctor(16),
      d20 = new Ctor(20);
    for (; k--;) {
      sin2_x = x.times(x);
      x = x.times(d5.plus(sin2_x.times(d16.times(sin2_x).minus(d20))));
    }

    return x;
  }


  /*
   * Return tan(x) to `wpr` significant digits, where 0 < x <= pi/2, and `x` and `Ctor.precision` are as
   * set by `toLessThanHalfPi` for `wpr`.
   *
   * Error bound, for use by `trig`:
   * The relative error is less than 40 * 10^-wpr.
   * If x > pi/4 use tan(x) = cot(pi/2 - x), as 1 - sin(x)^2 loses digits when x is near pi/2.
   * So the sine is of at most pi/4, i.e. at most 0.7072, and 1 - sin^2 >= 0.5. The relative errors are
   * then less than 10^(1-wpr) for the sine after it is truncated, 1.8 * 10^(1-wpr) for the square root,
   * and 10^(1-wpr) for the division. The errors of `x`, of pi/2 - x and of `sine` are relatively at
   * least 10 digits smaller.
   */
  function tangent(Ctor, x, wpr) {
    var cos, isCot, sin,

      // getPi cannot throw here as toLessThanHalfPi never sets Ctor.precision above the limit.
      y = getPi(Ctor, Ctor.precision, 1).times(0.5).minus(x);

    isCot = y.lt(x);
    sin = sine(Ctor, isCot ? y : x);

    Ctor.precision = wpr;
    sin = finalise(sin, wpr, 1, true);
    cos = new Ctor(1).minus(sin.times(sin)).sqrt();

    return isCot ? divide(cos, sin, wpr, 0) : divide(sin, cos, wpr, 0);
  }


  // Calculate Taylor series for `cos`, `sin` and `sinh`.
  function taylorSeries(Ctor, n, x, y, isHyperbolic) {
    var j, t, u, x2,
      i = 1,
      pr = Ctor.precision,
      k = Math.ceil(pr / LOG_BASE);

    external = false;
    x2 = x.times(x);
    u = new Ctor(y);

    for (;;) {
      t = divide(u.times(x2), new Ctor(n++ * n++), pr, 1);
      u = isHyperbolic ? y.plus(t) : y.minus(t);
      y = divide(t.times(x2), new Ctor(n++ * n++), pr, 1);
      t = u.plus(y);

      if (t.d[k] !== void 0) {
        for (j = k; t.d[j] === u.d[j] && j--;);
        if (j == -1) break;
      }

      j = u;
      u = y;
      y = t;
      t = j;
      i++;
    }

    external = true;
    t.d.length = k + 1;

    return t;
  }


  // Exponent e must be positive and non-zero.
  function tinyPow(b, e) {
    var n = b;
    while (--e) n *= b;
    return n;
  }


  // Return the absolute value of `x` reduced to less than or equal to half pi, with enough digits for
  // a trigonometric function of it to be calculated to `pr` significant digits plus 10 guard digits.
  // Return undefined if the precision of pi is insufficient.
  // Sets `quadrant`, and `Ctor.precision` to the working precision required by the returned value.
  // `trig` must first set `Ctor.rounding` to 1 and `Ctor.minE` and `Ctor.maxE` to their limits, and
  // must restore them all afterwards.
  //
  // Error bound, for use by `trig`:
  // The working precision is pr + 10 + d, and the absolute error of the returned value is less than
  // 80 * 10^-(pr + 10 + d).
  // pi is truncated to sd digits, so it is low by less than 10^(1-sd), and the quotient t is less than
  // 10^(e+1)/pi, so the error in t * pi is less than 3.2 * 10^(e+1-sd). Truncating t * pi adds less than
  // 10^(e+1-sd), and the subtractions and half pi less than 3 * 10^(1-sd). That totals less than
  // 80 * 10^(e-sd), and sd >= pr + 10 + e + d. The final truncation adds less than 10^(1-pr-10-d).
  function toLessThanHalfPi(Ctor, x, pr) {
    var e, halfPi, isOddT, isOver, pi, r, sd, t, y,
      d = 0,
      isNeg = x.s < 0;

    pr += 10;

    // If abs(x) < 1 no reduction is needed, so x is exact and d = 0.
    if (x.e < 0) {
      if (pr > PI_PRECISION) return;
      Ctor.precision = pr;
      quadrant = isNeg ? 4 : 1;
      return x.abs();
    }

    // The reduction loses about e + d digits, where e is the exponent of x, as the error in pi is
    // multiplied by the size of x, and d is the number of leading zeros in the distance from x to the
    // nearest multiple of half pi. As d is not known until x has been reduced, start with some spare
    // digits and only repeat the reduction if there were not enough.
    e = x.e;
    x = x.abs();

    for (;;) {
      sd = pr + e + d;

      // The spare digits must not cause the precision limit to be exceeded.
      if (sd < PI_PRECISION) sd = Math.min(sd + 20, PI_PRECISION);

      // Return here so that getPi cannot throw before the global state is restored.
      if (sd > PI_PRECISION) return;

      Ctor.precision = sd;
      pi = getPi(Ctor, sd, 1);
      halfPi = pi.times(0.5);
      isOddT = false;
      r = x;

      if (x.gt(halfPi)) {
        t = x.divToInt(pi);

        if (!t.isZero()) {
          r = x.minus(t.times(pi));
          isOddT = isOdd(t);
        }
      }

      // 0 <= r < pi
      y = halfPi.minus(r);
      isOver = y.s < 0;
      if (isOver) r = pi.minus(r);

      // r and abs(y) are now the distances from x to the nearest even and odd multiples of half pi.
      d = r.isZero() || y.isZero() ? sd - e : -Math.min(r.e, y.e);

      if (sd >= pr + e + d) break;
    }

    quadrant = isOver
      ? isOddT ? (isNeg ? 1 : 4) : (isNeg ? 3 : 2)
      : isOddT ? (isNeg ? 2 : 3) : (isNeg ? 4 : 1);

    // Keep only the digits that are needed, as any more would slow down the caller's calculation.
    // sd - e >= pr + d, as otherwise the loop would not have ended.
    Ctor.precision = sd = pr + d;

    return finalise(r, sd, 1);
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

    if (!x.isFinite()) {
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
        y = new Ctor(1);
        y.e = str.length - i;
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
          x = new Ctor(x);
          x.d = xd;
          x.e = e;
          x = divide(x, y, sd, rm, 0, base);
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
   * Throw if the precision of pi is insufficient, with the global state restored.
   *
   * Calculate the result to pr + n significant digits plus 10 guard digits, starting with n = 0.
   * From the error bounds in `toLessThanHalfPi`, `cosine`, `sine` and `tangent`, the error is then
   * less than 0.04 of a unit in the 5th guard digit. With d as in `toLessThanHalfPi`, the result is at
   * least 2/pi * 10^-d, and the error is less than:
   *   cos: (80 + 10 + 3321) * 10^-(pr+n+10+d), absolute
   *   sin: (80 + 10) * 10^-(pr+n+10+d), absolute, plus 605 * 10^-(pr+n+10+d), relative
   *   tan: 40 * 10^-(pr+n+10), relative
   * If abs(x) < 1 then d = 0, the reduction error is zero, and cos is greater than 0.54.
   *
   * Check the 5 guard digits from pr + n + 1. If n = 0 they are the rounding digits, and unless they are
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
    var isNeg, k, range, r, sd, wpr,
      n = 0,
      e = x.e,
      pr = Ctor.precision,
      rm = Ctor.rounding;

    // If x is tiny, the difference between the result and x (sin and tan) or 1 (cos) is too small to
    // reach a rounding boundary, so use x nudged down (sin) or up (tan), or 1 nudged down (cos).
    // x is a multiple of 10^(e+1-k), and every rounding boundary is a multiple of 5 * 10^(e-k), as
    // k > pr. If k <= -2e - 3, then the difference is less than abs(x)^3/2 < 10^(e-k)/2 for sin and
    // tan, or x^2/2 < 10^(-pr-2) for cos, and a nudge of 10^-(k+2) relative is less than 10^(e-k-1).
    // The nudged x is exact, and with `external` false it does not underflow before it is rounded,
    // e.g. if x is 1e-9e15.
    k = fn === cosine ? pr + 1 : Math.max(pr + 1, x.sd());

    // Nothing below may throw until these and Ctor.precision are restored.
    // Intermediate values must not underflow or overflow.
    Ctor.rounding = 1;
    range = setRange(Ctor);

    if (k <= -2 * e - 3) {
      Ctor.precision = k + 5;
      r = new Ctor(1)[fn === tangent ? 'plus' : 'minus']('1e-' + (k + 2));
      if (fn !== cosine) {
        external = false;
        r = x.abs().times(r);
        external = true;
      }
      quadrant = x.s < 0 ? 4 : 1;
    } else {
      for (;;) {
        wpr = pr + n;
        if (fn === tangent) wpr += 10;

        // Changes Ctor.precision. Returns undefined if the precision of pi is insufficient.
        r = toLessThanHalfPi(Ctor, x, wpr);
        if (!r) break;
        sd = Ctor.precision;
        r = fn(Ctor, r, wpr);

        // After the first check only a run of zeros or nines matters, so pass 1 as the rounding mode.
        if (!checkRoundingDigits(r.d, pr + n, n ? 1 : rm)) break;

        // abs(cos) and abs(sin) are less than 1, so if the result is within 10^-(pr+1) of 1, the exact
        // value is above the highest rounding boundary below 1, which is 1 - 5 * 10^-(pr+1).
        if (fn !== tangent) {
          Ctor.precision = pr + 2;

          if (r.gte(new Ctor(1).minus('1e-' + (pr + 1)))) {
            r = new Ctor(1).minus('1e-' + (pr + 2));
            break;
          }
        }

        k = getExtraDigits(x, sd);

        if (k < 1) {
          r = null;
          break;
        }

        n += k;
      }
    }

    Ctor.precision = pr;
    Ctor.rounding = rm;
    setRange(Ctor, range);

    if (!r) throw Error(precisionLimitExceeded);

    isNeg = fn === sine ? quadrant > 2
      : fn === cosine ? quadrant == 2 || quadrant == 3
      : quadrant == 2 || quadrant == 4;

    // Negate r itself, as r.neg() would apply minE and maxE to it before it is rounded.
    if (isNeg) r.s = -r.s;

    return finalise(r, pr, rm, true);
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
      pr = this.precision;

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
      k = pr + 1 + y.sd() + x.sd();

      // If x > 0 and y/x is tiny, atan(y/x) is nearer to zero than y/x by less than abs(y/x)^3/3, which
      // is too little to reach a rounding boundary, so use y/x truncated to k digits and nudged towards
      // zero. This is unlike `trig`, as y/x may have more than k digits.
      // If k <= -2e - 2, where e = y.e - x.e is at least the exponent of y/x, both that difference and
      // the nudge are less than u, a unit in the kth digit of y/x. Every rounding boundary is a multiple
      // of u, as k > precision + 1, so only y/x truncated could be a boundary between the result and the
      // nudged value. Then its digits after the (precision + 1)th would be a run of y.sd() + x.sd() zeros,
      // which in long division is never followed by a non-zero digit, so y/x would be exact and the result
      // and the nudged value both just nearer to zero than it.
      // With `external` false nothing overflows or underflows before the result is rounded, and the
      // product is exact. `precision` must still be k + 2 for 1 - 10^-(k+2) to be exact.
      if (x.s > 0 && k <= -2 * (y.e - x.e) - 2) {
        external = false;
        this.precision = k + 2;
        r = divide(y, x, k, 1).times(new this(1).minus('1e-' + (k + 2)));
        this.precision = pr;
        external = true;
        r = finalise(r, pr, this.rounding, true);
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
    if (!obj || typeof obj !== 'object') throw Error(decimalError + 'Object expected');
    var i, p, v,
      cfg = {},
      useDefaults = obj.defaults === true,
      ps = [
        'precision', 1, MAX_DIGITS,
        'rounding', 0, 8,
        'toExpNeg', -EXP_LIMIT, 0,
        'toExpPos', 0, EXP_LIMIT,
        'maxE', 0, EXP_LIMIT,
        'minE', -EXP_LIMIT, 0,
        'modulo', 0, 9
      ];

    for (i = 0; i < ps.length; i += 3) {
      p = ps[i];
      if (useDefaults) cfg[p] = DEFAULTS[p];
      if ((v = obj[p]) !== void 0) {
        if (mathfloor(v) === v && v >= ps[i + 1] && v <= ps[i + 2]) cfg[p] = v;
        else throw Error(invalidArgument + p + ': ' + v);
      }
    }

    if (p = 'crypto', useDefaults) cfg[p] = DEFAULTS[p];
    if ((v = obj[p]) !== void 0) {
      if (v === true || v === false || v === 0 || v === 1) {
        if (v) {
          if (typeof crypto != 'undefined' && crypto &&
            (crypto.getRandomValues || crypto.randomBytes)) {
            cfg[p] = true;
          } else {
            throw Error(cryptoUnavailable);
          }
        } else {
          cfg[p] = false;
        }
      } else {
        throw Error(invalidArgument + p + ': ' + v);
      }
    }

    // Always use a new object, so that `format` is never shared between constructors.
    if (p = 'format', useDefaults) cfg[p] = getFormat(DEFAULTS[p], {});
    if ((v = obj[p]) !== void 0) cfg[p] = getFormat(cfg[p] || this[p] || DEFAULTS[p], v);

    // Restore the internal state, in case an unexpected error, e.g. a stack overflow, left it changed.
    external = true;

    // All the values are valid.
    for (p in cfg) if (cfg.hasOwnProperty(p)) this[p] = cfg[p];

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
    var i, p, ps, cfg;

    /*
     * The Decimal constructor and exported function.
     * Return a new Decimal instance.
     *
     * v {number|string|bigint|Decimal} A numeric value.
     *
     */
    function Decimal(v) {
      var e, i, t,
        x = this;

      // Decimal called without new.
      if (!(x instanceof Decimal)) return new Decimal(v);

      // Retain a reference to this Decimal constructor, and shadow Decimal.prototype.constructor
      // which points to Object.
      x.constructor = Decimal;

      if (isDecimalInstance(v)) {
        x.s = v.s;

        if (external) {
          if (!v.d || v.e > Decimal.maxE) {

            // Infinity.
            x.e = NaN;
            x.d = null;
          } else if (v.e < Decimal.minE) {

            // Zero.
            x.e = 0;
            x.d = [0];
          } else {
            x.e = v.e;
            x.d = v.d.slice();
          }
        } else {
          x.e = v.e;
          x.d = v.d ? v.d.slice() : v.d;
        }

        return;
      }

      t = typeof v;

      if (t === 'number') {
        if (v === 0) {
          x.s = 1 / v < 0 ? -1 : 1;
          x.e = 0;
          x.d = [0];
          return;
        }

        if (v < 0) {
          v = -v;
          x.s = -1;
        } else {
          x.s = 1;
        }

        // Fast path for small integers.
        if (v === ~~v && v < 1e7) {
          for (e = 0, i = v; i >= 10; i /= 10) e++;

          if (external) {
            if (e > Decimal.maxE) {
              x.e = NaN;
              x.d = null;
            } else if (e < Decimal.minE) {
              x.e = 0;
              x.d = [0];
            } else {
              x.e = e;
              x.d = [v];
            }
          } else {
            x.e = e;
            x.d = [v];
          }

          return;
        }

        // Infinity or NaN?
        if (v * 0 !== 0) {
          if (!v) x.s = NaN;
          x.e = NaN;
          x.d = null;
          return;
        }

        return parseDecimal(x, v.toString());
      }

      if (t === 'string') {

        // Parse t, a copy of v without any sign, so that v is unchanged for the error message.
        if ((i = v.charCodeAt(0)) === 45) {  // -
          t = v.slice(1);
          x.s = -1;
        } else {
          t = i === 43 ? v.slice(1) : v;  // +
          x.s = 1;
        }

        if (isDecimal.test(t)) return parseDecimal(x, t);

        if (t === 'Infinity' || t === 'NaN') {
          if (!+t) x.s = NaN;
          x.e = NaN;
          x.d = null;
          return x;
        }

        // Get the lowercase char code of the second character.
        i = t.charCodeAt(1) | 32;

        // Remove underscores that are between digits.
        t = t.replace(i == 120 ? /([\da-f])_(?=[\da-f])/gi : /(\d)_(?=\d)/g, '$1');

        // b/B, o/O, x/X
        if (i == 98 || i == 111 || i == 120) {
          if (x = parseNonDecimal(x, t)) return x;
        } else if (isDecimal.test(t)) {
          return parseDecimal(x, t);
        }
      } else if (t === 'bigint') {
        if (v < 0) {
          v = -v;
          x.s = -1;
        } else {
          x.s = 1;
        }

        // The absolute BigInt has no decimal point, exponent or leading zeros.
        t = v.toString();
        return parseDigits(x, t, t.length, 0);
      }

      throw Error(invalidArgument + v);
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

    if (obj && typeof obj === 'object' && obj.defaults !== true) {
      cfg = {};

      // Any properties omitted from `obj.format` are taken from the `format` of this constructor.
      // `this` is undefined when the initial constructor is created.
      Decimal.format = (this || DEFAULTS).format;

      ps = [
        'precision', 'rounding', 'toExpNeg', 'toExpPos', 'maxE', 'minE', 'modulo', 'crypto',
        'format'
      ];
      for (i = 0; i < ps.length;) {
        p = ps[i++];
        cfg[p] = obj[p] === void 0 ? this[p] : obj[p];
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
    var n,
      args = argumentList(arguments),
      t = new this(0),
      i = 0,
      inf = 0,
      len = args.length;

    for (; i < len;) {

      // This may throw so `external` must be true here.
      n = new this(args[i++]);

      if (!n.d) {
        if (n.s) inf = 1;
        else t = n;
      } else if (!inf && t.d) {
        external = false;
        t = t.plus(n.times(n));
        external = true;
      }
    }

    // An infinite argument takes precedence over a NaN, same as Math.hypot.
    return inf ? new this(1 / 0) : t.sqrt();
  }


  /*
   * Return true if object is a Decimal instance (where Decimal is any Decimal constructor),
   * otherwise return false.
   *
   */
  function isDecimalInstance(obj) {
    return obj instanceof Decimal || obj && obj.toStringTag === tag || false;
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
    return new this(x).log(10);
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


  function normalizeSparseSum(entries) {
    var carry = 0,
      carryPos = 0,
      i = 0,
      len = entries.length,
      out = [],
      p, val;

    if (!len) return out;

    entries.sort(function (a, b) {
      return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
    });

    while (i < len || carry) {
      if (carry && (i >= len || entries[i][0] > carryPos)) {
        p = carryPos;
        val = carry;
      } else {
        p = entries[i][0];
        val = carry && p === carryPos ? carry : 0;
      }

      carry = 0;
      while (i < len && entries[i][0] === p) {
        val += entries[i++][1];
        if (val >= 1e15) {
          carry += mathfloor(val / BASE);
          val %= BASE;
        }
      }

      carry += mathfloor(val / BASE);
      val %= BASE;
      if (val) out.push([p, val]);
      carryPos = p + 1;
    }

    return out;
  }


  /*
   * Return a new Decimal whose value is the sum of the values in `args`, rounded to `precision`
   * significant digits using rounding mode `rounding`.
   *
   * Only the result is rounded, not the intermediate calculations.
   *
   * args {Array|Object} An array, or the arguments of a variadic method.
   *
   */
  function addAll(Ctor, args) {
    var baseExp, borrow, d, hasNegZero, hasPosZero, hasY, i, isTruncated, j, k, len,
      minPos, neg, negEntries, nonFinSign, p, pLo, pTop, pos, posEntries, sign, tailCmp,
      target, topBorrow, v, val, vd, x, xi, xp, xv, y, yi, yp, yv,
      pr = Ctor.precision,
      rm = Ctor.rounding;

    if (args.length < 3) {
      switch (args.length) {
        case 0: return new Ctor(0);
        case 1: return finalise(new Ctor(args[0]), pr, rm);
        case 2: return new Ctor(args[0]).plus(args[1]);
      }
    }

    posEntries = [];
    negEntries = [];
    nonFinSign = 0;
    hasNegZero = 0;
    hasPosZero = 0;

    for (i = 0; i < args.length; i++) {
      v = new Ctor(args[i]);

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

    if (nonFinSign != 0) return new Ctor(nonFinSign * Infinity);

    if (!posEntries.length && !negEntries.length) {
      return new Ctor(hasNegZero && (!hasPosZero || rm === 3) ? -0 : 0);
    }

    pos = normalizeSparseSum(posEntries);
    neg = normalizeSparseSum(negEntries);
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

    if (!sign) return new Ctor(rm === 3 ? -0 : 0);

    if (sign < 0) {
      x = neg;
      y = pos;
      p = xi;
      xi = yi;
      yi = p;
    } else {
      x = pos;
      y = neg;
    }

    pTop = x[xi][0];
    xv = x[xi][1];
    hasY = yi >= 0 && y[yi][0] === pTop;
    yv = hasY ? y[yi][1] : 0;
    topBorrow = 0;

    if (xv - yv === 1 && compareSparseSum(
      x, xi - 1, y, hasY ? yi - 1 : yi) < 0
    ) {
      topBorrow = 1;
      xi--;
      if (hasY) yi--;
      pTop--;
      while (
        !(xi >= 0 && x[xi][0] === pTop) &&
        yi >= 0 && y[yi][0] === pTop && y[yi][1] === BASE - 1
      ) {
        yi--;
        pTop--;
      }
      if (compareSparseSum(x, xi, y, yi) >= 0) {
        yi++;
        pTop++;
      }
    }

    k = Math.ceil(pr / LOG_BASE);
    minPos = xi >= 0 ? x[0][0] : pTop;
    if (yi >= 0 && y[0][0] < minPos) minPos = y[0][0];
    pLo = pTop - k > minPos ? pTop - k : minPos;
    len = pTop - pLo + 1;
    d = new Array(len);

    for (j = 0, p = pTop; j < len; j++, p--) {
      xv = xi >= 0 && x[xi][0] === p ? x[xi--][1] : 0;
      yv = yi >= 0 && y[yi][0] === p ? y[yi--][1] : 0;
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

    v = new Ctor(0);
    v.s = sign;
    v.d = d;
    v.e = getBase10Exponent(d, pTop);

    return finalise(v, pr, rm, isTruncated);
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
    return addAll(this, argumentList(arguments));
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
  Decimal.prototype.constructor = Decimal;
  Decimal['default'] = Decimal.Decimal = Decimal;

  // Create the internal constants from their string values.
  LN10 = new Decimal(LN10);
  PI = new Decimal(PI);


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
