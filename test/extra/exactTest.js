/*
 * Compare the results of decimal.js with exact calculations that use BigInt, for random values.
 *
 *   node exactTest
 *   node exactTest hypot sum -n 1000000
 *   node exactTest --file ../../decimal.mjs
 *   node exactTest --help
 *
 * These are the operations whose exact result can be found, i.e. all except the transcendental functions, which are
 * tested by mpmathTest.py and mpfr/mpfrTest.js. None of the code here is based on that of decimal.js.
 *
 * Many of the arguments are chosen so that the result is at a rounding boundary or very close to one, and have long
 * runs of zeros or nines, or digits with long gaps between them, as that is where mistakes are most likely.
 *
 * The sign of a Decimal that is zero is not checked.
 *
 * For some operations, multiplying the arguments by a power of ten has a simple effect on the result. For a quarter of
 * their tests that is done with a random power, so that the exponents may be as large as the limits of decimal.js.
 */

var fs = require('fs'),
  path = require('path'),
  url = require('url'),
  util = require('util'),

  // The default limit on the exponents of decimal.js.
  MAX_EXPONENT = 9e15,

  FORMAT = {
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
  },

  powersOfTen = [1n],
  seed;


// ---------------------------------------- Random numbers ---------------------------------------- //


// Return a pseudo-random number in the range [0, 1). This is the mulberry32 generator.
function random() {
  var t = seed = seed + 0x6d2b79f5 | 0;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}

// Return a random integer from `min` to `max` inclusive.
function randomInt(min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

function chance(probability) {
  return random() < probability;
}

function pick(values) {
  return values[randomInt(0, values.length - 1)];
}

function shuffle(values) {
  var i, j, t;
  for (i = values.length; i > 1;) {
    j = randomInt(0, --i);
    t = values[i];
    values[i] = values[j];
    values[j] = t;
  }
  return values;
}


// ----------------------------------------- Exact values ----------------------------------------- //


// An exact value is an object, { m, e }, that represents m * 10^e, where m is a BigInt.
function exact(m, e) {
  return { m: BigInt(m), e: e || 0 };
}

function tenTo(n) {
  if (n > 5000) return 10n ** BigInt(n);
  while (powersOfTen.length <= n) powersOfTen.push(powersOfTen[powersOfTen.length - 1] * 10n);
  return powersOfTen[n];
}

function absBigInt(m) {
  return m < 0n ? -m : m;
}

function countDigits(m) {
  return absBigInt(m).toString().length;
}

// Return the exponent of the first digit of a non-zero value.
function exponentOf(x) {
  return x.e + countDigits(x.m) - 1;
}

function abs(x) {
  return exact(absBigInt(x.m), x.e);
}

function negate(x) {
  return exact(-x.m, x.e);
}

// Return two integers and an exponent that represent x and y.
function align(x, y) {
  var e = Math.min(x.e, y.e);
  return [x.m * tenTo(x.e - e), y.m * tenTo(y.e - e), e];
}

function add(x, y) {
  var t = align(x, y);
  return exact(t[0] + t[1], t[2]);
}

function subtract(x, y) {
  return add(x, negate(y));
}

function multiply(x, y) {
  return exact(x.m * y.m, x.e + y.e);
}

function compare(x, y) {
  var t = align(x, y);
  return t[0] > t[1] ? 1 : t[0] < t[1] ? -1 : 0;
}

function power(x, n) {
  return exact(x.m ** BigInt(n), x.e * n);
}

// Return `x` * 10^`shift` in exponential notation. If `x` is a string, such as 'NaN', it is returned.
function toText(x, shift) {
  var digits, e;
  if (typeof x == 'string') return x;
  if (!x.m) return '0e+0';
  digits = absBigInt(x.m).toString();
  e = x.e + digits.length - 1 + (shift || 0);
  digits = digits.replace(/0+$/, '');
  return (x.m < 0n ? '-' : '') + digits[0] + (digits.length > 1 ? '.' + digits.slice(1) : '') +
    (e < 0 ? 'e' : 'e+') + e;
}


// ------------------------------------------- Rounding ------------------------------------------- //


// Return the integer that is n / d rounded using rounding mode `rm`.
function divideToInteger(n, d, rm) {
  var isUp,
    isNegative = n < 0n != d < 0n,
    a = absBigInt(n),
    b = absBigInt(d),
    q = a / b,
    r = a % b,

    // Above, equal to, or below zero if the remainder is more than, equal to, or less than a half.
    half = 2n * r - b;

  if (rm < 4) isUp = r && (rm == 0 || rm == (isNegative ? 3 : 2));
  else if (half) isUp = half > 0n;
  else isUp = rm == 4 || rm == 6 && q % 2n || rm == (isNegative ? 8 : 7);

  if (isUp) q++;
  return isNegative ? -q : q;
}

// Return n / d * 10^e rounded to `sd` significant digits.
function roundRatio(n, d, e, sd, rm) {
  var a = absBigInt(n),
    b = absBigInt(d),
    k = countDigits(a) - countDigits(b);

  if (!n) return exact(0);

  // Set k to the exponent of the first digit of n / d, then to that of the power of ten that gives `sd` digits.
  if (k < 0 ? a * tenTo(-k) < b : a < b * tenTo(k)) k--;
  k = sd - 1 - k;
  return exact(k < 0 ? divideToInteger(n, d * tenTo(-k), rm) : divideToInteger(n * tenTo(k), d, rm), e - k);
}

function roundTo(x, sd, rm) {
  return roundRatio(x.m, 1n, x.e, sd, rm);
}

// Round to `dp` decimal places, which may be negative.
function roundToPlaces(x, dp, rm) {
  var k = -x.e - dp;
  return k > 0 ? exact(divideToInteger(x.m, tenTo(k), rm), -dp) : x;
}

// Return the integer part of the nth root of the integer `m`.
function integerRoot(m, n) {
  var next, r;
  if (m < 2n) return m;
  r = 1n << BigInt(Math.ceil(m.toString(2).length / n));
  n = BigInt(n);
  for (;;) {
    next = ((n - 1n) * r + m / r ** (n - 1n)) / n;
    if (next >= r) return r;
    r = next;
  }
}

// Return the nth root of `x` rounded to `sd` significant digits.
function root(x, n, sd, rm) {
  var isExact, k, m, r;
  if (!x.m) return x;

  // Append enough zeros for the root to have more than `sd` digits, and for the exponent to be a multiple of n.
  k = Math.max(0, n * (sd + 3) - countDigits(x.m));
  while ((x.e - k) % n) k++;
  m = absBigInt(x.m) * tenTo(k);
  r = integerRoot(m, n);
  isExact = r ** BigInt(n) == m;

  // The last digit represents any that follow.
  r = r * 10n + (isExact ? 0n : 1n);
  return roundTo(exact(x.m < 0n ? -r : r, (x.e - k) / n - 1), sd, rm);
}


// ---------------------------------------- Random values ----------------------------------------- //


// Return from 1 to `max` digits, of which the first isn't 0. There are often runs of the same digit, and the number of
// digits is often near a multiple of 7, as that is how many are in each element of the digits array of a Decimal.
function randomDigits(max) {
  var digits = '' + randomInt(1, 9),
    hasRuns = chance(0.6),
    count = chance(0.3) ? 7 * randomInt(1, Math.ceil(max / 7)) + randomInt(-1, 1) : randomInt(1, max);

  while (digits.length < count) {
    if (hasRuns) digits += pick(['0', '9', '5', '4', '1', '' + randomInt(0, 9)]).repeat(randomInt(1, pick([4, 4, 20])));
    else digits += randomInt(0, 9);
  }
  return digits.slice(0, Math.min(count, max));
}

function randomSign(x) {
  return chance(0.5) ? negate(x) : x;
}

// Return the positive value d.ddd * 10^e.
function fromDigits(digits, e) {
  return exact(digits, e - digits.length + 1);
}

// Return the sum of from one to four multiples of powers of ten, with gaps of up to `maxGap` digits between them.
function sparseValue(maxGap) {
  var i,
    e = randomInt(-20, 20),
    x = exact(randomInt(1, 9), e);
  for (i = randomInt(0, 3); i--;) x = add(x, randomSign(exact(randomInt(1, 99), e -= randomInt(1, maxGap))));
  return x.m > 0n ? x : sparseValue(maxGap);
}

// Return a positive value.
function randomValue(maxDigits, maxExponent) {
  if (!maxDigits && chance(0.15)) return sparseValue(60);
  maxExponent = maxExponent || pick([3, 10, 30, 80, 250]);
  return fromDigits(randomDigits(maxDigits || 50), randomInt(-maxExponent, maxExponent));
}

// Return a value that is smaller than 10^e, usually by a lot. It may be negative.
function tinyValue(e) {
  return randomSign(fromDigits(randomDigits(3), e - pick([1, 2, 7, 8, 14, 20, 60, 100, 200]) - randomInt(0, 8)));
}

// Return a positive value with a first digit of exponent `e` that, for a precision of `p`, is exactly representable or
// is half way between values that are.
function boundary(p, e) {
  var digits = chance(0.1) ? '9'.repeat(p) : randomDigits(p);
  if (chance(0.6)) digits = digits.padEnd(p, randomInt(0, 9)) + '5';
  return fromDigits(digits, e == null ? randomInt(-20, 20) : e);
}

// Return a positive value that is at such a boundary, or very close to one.
function nearBoundary(p, e) {
  var x = boundary(p, e);
  return chance(0.4) ? x : add(x, tinyValue(exponentOf(x) - p));
}

// Return a random number of decimal places. Half are negative.
function randomPlaces() {
  return chance(0.5) ? -randomInt(1, pick([3, 9, 30])) : randomInt(0, pick([3, 9, 40]));
}

// Return a value that is at, or very close to, a boundary when rounding to `dp` decimal places. It may be zero, or much
// smaller than the least non-zero value with that many places, or be rounded up to a value with more digits.
function nearPlace(dp) {
  var x = exact(pick([0, 0, 1, randomInt(1, 2000), randomDigits(20), tenTo(randomInt(1, 12)) - 1n]), -dp);
  if (chance(0.6)) x = add(x, exact(5, -dp - 1));
  if (chance(0.6)) x = add(x, tinyValue(-dp));
  return randomSign(x);
}

// Return `count` or more values whose sum is at, or very close to, a boundary.
function randomTerms(p, count) {
  var i,
    rest = randomSign(nearBoundary(p)),
    e = exponentOf(rest),
    terms = [];

  for (i = 1; i < count; i++) {
    terms.push(chance(0.4) ? tinyValue(e - p) : randomSign(randomValue(40, 20)));
    rest = subtract(rest, terms[i - 1]);
  }
  terms.push(rest);
  if (chance(0.3)) for (i = randomInt(1, 5); i--;) terms.push(tinyValue(e - p));
  return shuffle(terms);
}

// Return values where the square root of the sum of their squares is at, or very close to, a boundary.
function randomSides(p, count) {
  var c, e, i, j, k, rest, sides, x, y;

  if (chance(0.15)) {

    // The result is an integer multiplied by k.
    k = BigInt(randomDigits(Math.max(1, p - 1)));
    sides = pick([[3, 4], [5, 12], [1, 2, 2], [2, 3, 6], [1, 4, 8], [2, 4, 5, 6]]).map(function (x) {
      return exact(BigInt(x) * k);
    });
  } else if (chance(0.3)) {

    // If c = x^2 + y^2 * 10^-2j then c^2 is the sum of the squares of x^2, xy * 10^-j, xy * 10^-j and y^2 * 10^-2j.
    // The last is sometimes omitted, so that the sum is just below c^2.
    x = randomInt(1, 30);
    y = randomInt(1, 30);
    j = randomInt(1, p);
    sides = [exact(x * x), exact(x * y, -j), exact(x * y, -j)];
    if (chance(0.3)) sides.push(exact(y * y, -2 * j));
  } else {

    // Subtract the square of each value from c^2, then use the square root of what is left.
    c = boundary(p, p);
    k = p + pick([2, 5, 10, 20, 40, 80]);
    rest = multiply(c, c);
    if (chance(0.5)) rest = add(rest, randomSign(exact(1, -pick([0, 1, p, 2 * p, 3 * p]))));
    sides = [];
    for (i = 1; i < count && rest.m > 0n; i++) {
      x = root(rest, 2, k, 1);
      if (i < count - 1 && chance(0.5)) x = roundTo(multiply(x, exact(randomInt(1, 9), -1)), randomInt(1, 30), 1);
      sides.push(x);
      rest = subtract(rest, multiply(x, x));
    }
  }

  // Add some that are too small to affect the result, except that it may no longer be exact.
  if (chance(0.6)) {
    e = Math.max.apply(null, sides.map(exponentOf));
    for (i = randomInt(1, chance(0.1) ? 200 : 4); i--;) {
      sides.push(fromDigits(randomDigits(3), e - pick([p, 2 * p, 3 * p, 60, 100, 200]) + randomInt(-9, 9)));
    }
  }

  e = randomInt(-20, 20);
  return shuffle(sides).map(function (x) { return randomSign(exact(x.m, x.e + e)); });
}


// ------------------------------------------- Strings -------------------------------------------- //


// Return the digits of abs(x) in fixed-point notation, with `dp` decimal places. It must not have more than that.
function toFixedText(x, dp) {
  var digits;
  dp = Math.max(dp, 0);
  digits = (absBigInt(x.m) * tenTo(Math.max(0, x.e + dp)) / tenTo(Math.max(0, -x.e - dp))).toString();
  if (!dp) return digits;
  digits = digits.padStart(dp + 1, '0');
  return digits.slice(0, -dp) + '.' + digits.slice(-dp);
}

// Return abs(x) in exponential notation with `sd` significant digits. It must not have more than that.
function toExponentialText(x, sd) {
  var digits = absBigInt(x.m).toString(),
    e = exponentOf(x);
  digits = digits.slice(0, sd).padEnd(sd, '0');
  return digits[0] + (sd > 1 ? '.' + digits.slice(1) : '') + (e < 0 ? 'e' : 'e+') + e;
}

// Return the least number of decimal places that x can be written with.
function countPlaces(x) {
  return x.m ? Math.max(0, -x.e - /0*$/.exec(x.m.toString())[0].length) : 0;
}

// Return `x` in fixed-point notation, formatted as documented for `toFormat`.
// `x` may be 'NaN', 'Infinity', '-Infinity' or '-0', and `dp` may be undefined, null, an integer or an array.
function toFormatText(x, dp, rm, format) {
  var groups, max, min, places, size, text,
    sign = format.positiveSign,
    wholeSize = format.groupSize;

  if (x == 'NaN') return format.prefix + x + format.suffix;
  if (x == '-0') {
    x = exact(0);
    sign = '';
  } else if (x == '-Infinity' || x.m < 0n) sign = format.negativeSign;
  if (/Inf/.test(x)) return format.prefix + sign + 'Infinity' + format.suffix;

  if (Array.isArray(dp)) {
    min = dp[0] == null ? 0 : dp[0];
    max = dp[1] == null ? Infinity : dp[1];

    // Round to `max` decimal places, then use only as many as are needed, but at least `min`.
    if (max < Infinity) x = roundToPlaces(x, max, rm);
    places = Math.min(Math.max(countPlaces(x), min), max);
  } else {
    places = dp == null ? countPlaces(x) : dp;
  }

  text = toFixedText(roundToPlaces(x, places, rm), places).split('.');

  // Take the groups of integer digits from the right.
  if (wholeSize) {
    groups = [];
    for (size = wholeSize; text[0].length > size; size = format.secondaryGroupSize || wholeSize) {
      groups.unshift(text[0].slice(-size));
      text[0] = text[0].slice(0, -size);
    }
    groups.unshift(text[0]);
    text[0] = groups.join(format.groupSeparator);
  }

  // Take the groups of fraction digits from the left.
  if (text[1] && format.fractionGroupSize) {
    text[1] = text[1].match(RegExp('.{1,' + format.fractionGroupSize + '}', 'g')).join(format.fractionGroupSeparator);
  }

  return format.prefix + sign + text.join(format.decimalSeparator) + format.suffix;
}

// Return some of the properties of a format, a few of which are undefined.
function randomFormat() {
  var format = {},
    values = {
      prefix: ['', '$', '-', 'Total: '],
      negativeSign: ['-', '(', '', '\u2212', '-$'],
      positiveSign: ['', '+', '$'],
      groupSeparator: [',', '.', ' ', '', '$&', '--'],
      groupSize: [0, 1, 2, 3, 4, 7, 40, 1e9],
      secondaryGroupSize: [0, 1, 2, 3, 5, 40, 1e9],
      decimalSeparator: ['.', ',', '', '$1', ' . '],
      fractionGroupSeparator: [' ', '', ',', '$$'],
      fractionGroupSize: [0, 1, 2, 3, 5, 40, 1e9],
      suffix: ['', ')', '%', ' USD']
    },
    probability = pick([0, 0.2, 0.5, 1]);

  Object.keys(values).forEach(function (name) {
    if (chance(probability)) format[name] = chance(0.05) ? undefined : pick(values[name]);
  });
  return format;
}

// Return a format with the properties of `format`, and with those of `base` for any that are missing or undefined.
function mergeFormat(base, format) {
  var merged = Object.assign({}, base);
  Object.keys(format).forEach(function (name) {
    if (format[name] !== undefined) merged[name] = format[name];
  });
  return merged;
}

// Return the code for a value.
function toCode(value) {
  return util.inspect(value, { breakLength: Infinity, maxArrayLength: null, maxStringLength: null });
}


// ------------------------------------------ Other bases ----------------------------------------- //


// Return the numerator and denominator of `x` rounded to `sd` significant digits in a base other than ten.
function roundInBase(x, sd, rm, base) {
  var k,
    n = x.m * tenTo(Math.max(0, x.e)),
    d = tenTo(Math.max(0, -x.e));

  // Return the numerator and denominator of base^k.
  function toPower(k) {
    return k < 0 ? [1n, BigInt(base) ** BigInt(-k)] : [BigInt(base) ** BigInt(k), 1n];
  }

  // Set k to the exponent of the first digit.
  k = absBigInt(n).toString(base).length - d.toString(base).length;
  if (absBigInt(n) * toPower(k)[1] < d * toPower(k)[0]) k--;
  k = toPower(sd - 1 - k);
  return [divideToInteger(n * k[0], d * k[1], rm) * k[1], k[0]];
}

// Return the numerator and denominator of the value of text such as '-0x1.8p+4'.
function parseInBase(text) {
  var parts = /^(-?)(0[box])([\da-f]+)\.?([\da-f]*)(?:p([+-]\d+))?$/.exec(text),
    bits = { '0b': 1, '0o': 3, '0x': 4 }[parts[2]],
    n = BigInt(parts[2] + parts[3] + parts[4]),
    k = +(parts[5] || 0) - bits * parts[4].length;
  if (parts[1]) n = -n;
  return k < 0 ? [n, 1n << BigInt(-k)] : [n << BigInt(k), 1n];
}

// Return n * 2^k.
function timesPowerOfTwo(n, k) {
  return k < 0 ? exact(n * 5n ** BigInt(-k), k) : exact(n << BigInt(k));
}


// ------------------------------------------- Fractions ------------------------------------------ //


// Return the numerator and denominator of the least possible difference between n / d and a fraction whose denominator
// is not above `maxD`. The nearest is a convergent of the continued fraction of n / d, or the last semiconvergent.
function leastDifference(n, d, maxD) {
  var k, q, t, x, y,
    p0 = 0n, q0 = 1n, p1 = 1n, q1 = 0n,
    a = n,
    b = d;

  function difference(p, q) {
    return [absBigInt(p * d - n * q), q * d];
  }

  while (b) {
    k = a / b;
    q = k * q1 + q0;
    if (q > maxD) break;
    t = k * p1 + p0;
    p0 = p1;
    q0 = q1;
    p1 = t;
    q1 = q;
    t = a % b;
    a = b;
    b = t;
  }
  if (!b) return [0n, 1n];

  k = (maxD - q0) / q1;
  x = difference(p1, q1);
  y = difference(k * p1 + p0, k * q1 + q0);
  return y[0] * x[1] < x[0] * y[1] ? y : x;
}

function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}


// ------------------------------------------ Operations ------------------------------------------ //


// Each function returns a test, for precision `p` and rounding mode `rm`:
//   args       the exact values for which x, y and z in the code are Decimals, and `args` is an array of them all
//   code       the code to run
//   expected   the result, either an exact value or, if the code doesn't return a Decimal, a string
//   check      instead of `expected`, a function that returns whether the result, a string, is correct
//   settings   any settings other than the precision and rounding mode
//   precision  the precision, if it isn't to be `p`
//   scale      'both' if multiplying all the arguments by a power of ten does the same to the result, 'first' if
//              multiplying only the first does, or 'none' if multiplying them all has no effect on the result

var OPERATIONS = {

  plus: function (p, rm) {
    var args = chance(0.7) ? randomTerms(p, 2).slice(0, 2) : [randomSign(randomValue()), randomSign(randomValue())];
    return {
      args: args,
      code: 'x.plus(y)',
      expected: roundTo(add(args[0], args[1]), p, rm),
      scale: 'both'
    };
  },

  minus: function (p, rm) {
    var args = chance(0.7) ? randomTerms(p, 2).slice(0, 2) : [randomSign(randomValue()), randomSign(randomValue())];
    args[1] = negate(args[1]);
    return {
      args: args,
      code: 'x.minus(y)',
      expected: roundTo(subtract(args[0], args[1]), p, rm),
      scale: 'both'
    };
  },

  times: function (p, rm) {
    var x = randomValue(),
      y = randomValue();

    // The product is near a boundary, as dividing by a power of 2 or 5 is exact.
    if (chance(0.6)) {
      y = power(exact(pick([2, 5])), randomInt(0, 40));
      x = nearBoundary(p);
      x = exact(x.m * tenTo(40) / y.m, x.e - 40);
    }
    x = randomSign(x);
    y = randomSign(y);
    return { args: [x, y], code: 'x.times(y)', expected: roundTo(multiply(x, y), p, rm), scale: 'first' };
  },

  div: function (p, rm) {
    var y = randomSign(randomValue()),
      x = randomSign(chance(0.7) ? multiply(nearBoundary(p), y) : randomValue());
    return { args: [x, y], code: 'x.div(y)', expected: roundRatio(x.m, y.m, x.e - y.e, p, rm), scale: 'first' };
  },

  divToInt: function (p, rm) {
    var y = randomSign(randomValue()),
      x = randomSign(chance(0.7) ? multiply(nearBoundary(p, randomInt(-3, 60)), y) : randomValue()),
      t = align(x, y);
    return {
      args: [x, y],
      code: 'x.divToInt(y)',
      expected: roundTo(exact(divideToInteger(t[0], t[1], 1)), p, rm),
      scale: 'none'
    };
  },

  mod: function (p, rm) {
    var q, t, x,
      modulo = randomInt(0, 9),
      y = randomValue();

    if (chance(0.005)) {

      // The quotient is a huge integer plus a half, and may be odd or even.
      x = exact(pick([1, 3, 7, 9]), randomInt(2100, 2400));
      y = exact(2n ** BigInt(x.e + 1) * pick([1n, 5n, 25n]));
      modulo = 6;
    } else if (chance(0.3)) {
      x = randomValue();
    } else {

      // The quotient is near an integer, or an integer plus a half.
      x = multiply(y, exact(pick([0, 1, 2, 3, randomInt(0, 1e9)]), pick([0, 0, 5, 40, 200, randomInt(1400, 3000)])));
      if (chance(0.5)) x = add(x, multiply(y, exact(5, -1)));
      if (chance(0.7)) x = add(x, tinyValue(exponentOf(y)));
    }
    x = randomSign(x);
    y = randomSign(y);
    t = align(x, y);
    q = modulo == 9 ? divideToInteger(t[0], absBigInt(t[1]), 3) * (y.m < 0n ? -1n : 1n)
      : divideToInteger(t[0], t[1], modulo);
    return {
      args: [x, y],
      code: 'x.mod(y)',
      settings: { modulo: modulo },
      expected: roundTo(exact(t[0] - q * t[1], t[2]), p, rm),
      scale: 'both'
    };
  },

  sum: function (p, rm) {
    var args = randomTerms(p, randomInt(1, chance(0.1) ? 40 : 6));
    return {
      args: args,
      code: 'Decimal.sum(args)',
      expected: roundTo(args.reduce(add), p, rm),
      scale: 'both'
    };
  },

  hypot: function (p, rm) {
    var args = randomSides(p, randomInt(2, chance(0.1) ? 20 : 5)),
      squares = args.map(function (x) { return multiply(x, x); });
    return { args: args, code: 'Decimal.hypot(args)', expected: root(squares.reduce(add), 2, p, rm), scale: 'both' };
  },

  sqrt: function (p, rm) {
    var x = chance(0.7) ? power(nearBoundary(p), 2) : randomValue();
    if (chance(0.3)) x = abs(add(x, tinyValue(exponentOf(x) - 2 * p)));
    return { args: [x], code: 'x.sqrt()', expected: root(x, 2, p, rm) };
  },

  rootn: function (p, rm) {
    var n = pick([1, 2, 3, 3, 4, 5, 6, 7, 10, 13]),
      x = chance(0.7) ? power(nearBoundary(Math.min(p, 20)), n) : randomValue();
    if (chance(0.3)) x = abs(add(x, tinyValue(exponentOf(x) - n * p)));
    if (n % 2) x = randomSign(x);
    return {
      args: [x],
      code: n == 3 && chance(0.5) ? 'x.cbrt()' : 'x.rootn(' + n + ')',
      expected: root(x, n, p, rm)
    };
  },

  // For integer powers only.
  pow: function (p, rm) {
    var n = randomInt(0, chance(0.2) ? 60 : 9),
      x = randomSign(chance(0.5) ? randomValue(30, 10) : root(nearBoundary(p), n || 1, p + randomInt(0, 30), 1)),
      y = power(x, n);
    if (chance(0.3)) return { args: [x], code: 'x.pow(-' + n + ')', expected: roundRatio(1n, y.m, -y.e, p, rm) };
    return { args: [x], code: 'x.pow(' + n + ')', expected: roundTo(y, p, rm) };
  },

  // The methods that round to an integer.
  round: function (p, rm) {
    var name = pick(['ceil', 'floor', 'trunc', 'round']),
      x = randomSign(randomValue());
    if (chance(0.7)) x = add(exact(5 * randomInt(-20, 20), -1), chance(0.5) ? tinyValue(0) : exact(0));
    return {
      args: [x],
      code: 'x.' + name + '()',
      expected: roundToPlaces(x, 0, { ceil: 2, floor: 3, trunc: 1, round: rm }[name])
    };
  },

  toDP: function (p, rm) {
    var dp = randomPlaces(),
      x = chance(0.7) ? nearPlace(dp) : randomSign(randomValue());
    return { args: [x], code: 'x.toDP(' + dp + ', ' + rm + ')', expected: roundToPlaces(x, dp, rm) };
  },

  toSD: function (p, rm) {
    var x = randomSign(chance(0.7) ? nearBoundary(p) : randomValue());
    return {
      args: [x],
      code: chance(0.5) ? 'x.toSD()' : 'x.toSD(' + p + ', ' + rm + ')',
      expected: roundTo(x, p, rm),
      scale: 'both'
    };
  },

  toNearest: function (p, rm) {
    var t,
      x = randomSign(randomValue()),
      y = randomSign(randomValue(20));

    // Near a multiple of y, or half way between multiples.
    if (chance(0.7)) {
      x = multiply(y, exact(5 * randomInt(-1e6, 1e6), -1));
      if (chance(0.6)) x = add(x, tinyValue(exponentOf(y)));
    }
    t = align(x, y);
    t[1] = absBigInt(t[1]);
    return {
      args: [x, y],
      code: 'x.toNearest(y, ' + rm + ')',
      expected: exact(divideToInteger(t[0], t[1], rm) * t[1], t[2]),
      scale: 'both'
    };
  },

  toFraction: function () {
    var x = randomSign(chance(0.4) ? sparseValue(30) : randomValue(20, 10)),
      maxD = chance(0.8) ? BigInt(randomDigits(25)) * tenTo(pick([0, 0, 10, 40])) : null,
      n = absBigInt(x.m) * tenTo(Math.max(0, x.e)),
      d = tenTo(Math.max(0, -x.e)),
      least = leastDifference(n, d, maxD || d);
    return {
      args: [x],
      code: 'x.toFraction(' + toCode(maxD || undefined) + ').map(function (x) { return x.toFixed(); })',
      expected: 'the nearest fraction in its lowest terms',

      // There can be two fractions that are equally near.
      check: function (result) {
        var parts = result.split(',').map(BigInt),
          a = absBigInt(parts[0]),
          b = parts[1];
        return b > 0n && b <= (maxD || d) && gcd(a, b) == 1n && (!a || parts[0] < 0n == x.m < 0n) &&
          absBigInt(a * d - n * b) * least[1] == least[0] * b * d;
      }
    };
  },

  compare: function (p) {
    var difference, result, tolerance, within,
      x = randomSign(chance(0.5) ? randomValue() : nearBoundary(p)),
      y = chance(0.7) ? x : randomSign(randomValue());

    if (chance(0.7)) y = add(y, tinyValue(exponentOf(y)));
    difference = abs(subtract(x, y));

    // Often the same as the difference, or almost the same.
    tolerance = chance(0.7) ? difference : randomValue();
    if (chance(0.5)) tolerance = abs(add(tolerance, tinyValue(tolerance.m ? exponentOf(tolerance) : 0)));

    result = compare(x, y);
    within = compare(difference, tolerance) > 0 ? result : 0;

    return {
      args: [x, y, tolerance],
      code: '[x.cmp(y), x.eq(y), x.gt(y), x.gte(y), x.lt(y), x.lte(y), x.cmp(y, z), x.eq(y, z), x.gt(y, z), ' +
        'x.gte(y, z), x.lt(y, z), x.lte(y, z), Decimal.max(y, z, x).eq(x), Decimal.min(y, z, x).eq(x)]',
      expected: [
        result, result == 0, result > 0, result >= 0, result < 0, result <= 0,
        within, within == 0, within > 0, within >= 0, within < 0, within <= 0,
        result >= 0 && compare(x, tolerance) >= 0, result <= 0 && compare(x, tolerance) <= 0
      ].join(),
      scale: 'none'
    };
  },

  toBigInt: function (p, rm) {
    var x = randomSign(randomValue());
    if (chance(0.6)) x = add(exact(5 * randomInt(-20, 20), -1), tinyValue(0));
    x = { x: x, rounded: roundToPlaces(x, 0, rm) };
    return {
      args: [x.x],
      code: 'x.toBigInt()',
      expected: (x.rounded.m < 0n ? '-' : '') + toFixedText(x.rounded, 0)
    };
  },

  toFixed: function (p, rm) {
    var dp = randomPlaces(),
      x = chance(0.7) ? nearPlace(dp) : randomSign(randomValue());
    return {
      args: [x],
      code: 'x.toFixed(' + dp + ', ' + rm + ')',
      expected: (x.m < 0n ? '-' : '') + toFixedText(roundToPlaces(x, dp, rm), dp)
    };
  },

  toExponential: function (p, rm) {
    var dp = randomInt(0, 40),
      x = randomSign(chance(0.7) ? nearBoundary(randomInt(1, 30)) : randomValue());
    return {
      args: [x],
      code: 'x.toExponential(' + dp + ', ' + rm + ')',
      expected: (x.m < 0n ? '-' : '') + toExponentialText(roundTo(x, dp + 1, rm), dp + 1)
    };
  },

  toPrecision: function (p, rm) {
    var sd = randomInt(1, 40),
      x = randomSign(chance(0.7) ? nearBoundary(randomInt(1, 30)) : randomValue()),
      rounded = roundTo(x, sd, rm),
      e = exponentOf(rounded);
    return {
      args: [x],
      code: 'x.toPrecision(' + sd + ', ' + rm + ')',
      expected: (x.m < 0n ? '-' : '') +
        (e >= sd || e <= -7 ? toExponentialText(rounded, sd) : toFixedText(rounded, sd - 1 - e))
    };
  },

  toFormat: function (p, rm) {
    var args, options,
      dp = randomPlaces(),
      settings = randomFormat(),
      x = chance(0.7) ? nearPlace(dp) : randomSign(randomValue(chance(0.5) ? 20 : 0)),
      mode = randomInt(0, 8);

    if (chance(0.1)) x = pick([exact(0), '-0', 'NaN', 'Infinity', '-Infinity']);

    // The least and greatest number of decimal places, either or both of which can be omitted.
    if (chance(0.4)) {
      dp = pick([[dp - randomInt(0, 20), dp], [dp, dp + randomInt(0, 20)], [dp, dp], [null, dp], [undefined, dp],
        [dp, null], [dp, undefined], [dp], []]);

      // Rounding to the greatest number of places may give a value that needs fewer.
      if (dp[1] > 0 && chance(0.5)) {
        x = add(exact(randomInt(-2000, 2000), -randomInt(0, dp[1])), tinyValue(-dp[1]));
      }
    }

    // Any of the arguments can be omitted, null or undefined.
    if (chance(0.2)) dp = pick([null, undefined]);
    if (chance(0.4)) mode = pick([null, undefined]);
    options = chance(0.3) ? pick([null, undefined]) : randomFormat();
    args = [dp, mode, options];
    if (mode == null && chance(0.5)) args.splice(1, 1);
    if (dp == null && args.length == 2 && chance(0.5)) args.shift();
    while (args.length && args[args.length - 1] == null && chance(0.5)) args.pop();

    return {
      args: [x],
      code: 'x.toFormat(' + args.map(toCode).join(', ') + ')',
      settings: { format: settings },
      expected: toFormatText(x, dp, mode == null ? rm : mode, mergeFormat(mergeFormat(FORMAT, settings), options || {}))
    };
  },

  // To binary, octal and hexadecimal. If the number of significant digits is given, the value is rounded to the number
  // of bits that has them when the first digit is 1.
  toBase: function (p, rm) {
    var expected, i, k, n,
      base = pick([2, 8, 16]),
      bits = Math.log2(base),
      sd = chance(0.7) ? randomInt(1, 60) : 0,
      count = sd ? sd * bits - bits + 1 : p * bits,
      x = randomValue(30, 20);

    // At a boundary in this base, or very close to one.
    if (chance(0.7)) {
      n = 1n;
      for (i = count - randomInt(0, 1); i-- > 0;) n = n * 2n + BigInt(randomInt(0, 1));
      k = randomInt(-60, 20);
      x = timesPowerOfTwo(n, k);
      if (chance(0.6)) x = add(x, tinyValue(exponentOf(x) - 20));
    }
    x = randomSign(x);
    expected = sd ? roundInBase(x, count, rm, 2) : roundInBase(x, p, rm, base);
    return {
      args: [x],
      code: 'x.' + { 2: 'toBinary', 8: 'toOctal', 16: 'toHex' }[base] + '(' + (sd ? sd + ', ' + rm : '') + ')',
      expected: expected[0].toString(base) + ' / ' + expected[1].toString(base) + ', in base ' + base,
      check: function (result) {
        result = parseInBase(result);
        return result[0] * expected[1] == expected[0] * result[1];
      }
    };
  },

  // From binary, octal and hexadecimal.
  fromBase: function (p, rm) {
    var digits, i, places, t,
      base = pick([2, 8, 16]),
      bits = Math.log2(base),
      k = 0,
      n = BigInt(randomDigits(40));

    if (chance(0.3)) {

      // A multiple of 5^i, divided by 10^i, that is at a boundary. Then add a tiny amount.
      p = randomInt(1, 60);
      i = randomInt(0, Math.floor(p / 0.7));
      t = 5n ** BigInt(i);
      n = tenTo(p) / t * BigInt(randomInt(1, 9)) + BigInt(randomInt(0, 1e6)) * 2n + 1n;
      k = -i;
      if (chance(0.7)) {
        i = randomInt(1, pick([10, 60, 300]));
        n = (n << BigInt(i)) + pick([1n, -1n]);
        k -= i;
      }
    } else if (chance(0.3)) {

      // The integer nearest to a tiny boundary value multiplied by a large power of 2.
      p = randomInt(1, 12);
      t = boundary(p, randomInt(-200, -40));
      k = -Math.ceil((randomInt(5, 40) - exponentOf(t)) / Math.log10(2));
      n = divideToInteger(t.m << BigInt(-k), tenTo(-t.e), 4);
    } else if (chance(0.5)) {
      t = roundToPlaces(nearBoundary(p, randomInt(1, p + 3)), 0, 1);
      n = t.m * tenTo(Math.max(0, t.e));
    } else {
      k = randomInt(-120, 120);
    }

    // The digits are those of n, with `places` of them after the point.
    digits = n.toString(base);
    places = chance(0.5) ? randomInt(0, Math.min(20, digits.length - 1)) : 0;
    i = k + places * bits;
    if (places) digits = digits.slice(0, -places) + '.' + digits.slice(-places);
    if (i || chance(0.3)) digits += 'p' + i;
    digits = { 2: '0b', 8: '0o', 16: '0x' }[base] + digits;
    n = chance(0.3) ? -n : n;
    if (n < 0n) digits = '-' + digits;

    return {
      args: [],
      code: 'new Decimal(' + toCode(digits) + ')',
      precision: p,
      expected: roundTo(timesPowerOfTwo(n, k), p, rm)
    };
  }
};


// -------------------------------------------- Running ------------------------------------------- //


// Return the exponent of a random power of ten by which `values` can be multiplied without exceeding the limits.
function randomShift(values) {
  var exponents = values.filter(function (x) { return x.m; }).map(exponentOf),
    max = MAX_EXPONENT - Math.max.apply(null, exponents),
    min = -MAX_EXPONENT - Math.min.apply(null, exponents);
  if (!exponents.length) return 0;
  return pick([max - randomInt(0, 3), min + randomInt(0, 3), Math.floor(min + random() * (max - min)),
    Math.floor((min + random() * (max - min)) / 2)]);
}

// Return the text of the expected value multiplied by 10^`shift`, after applying the limits on the exponent.
function applyLimits(x, shift) {
  var e = x.m ? exponentOf(x) + shift : 0;
  if (e > MAX_EXPONENT) return x.m < 0n ? '-Infinity' : 'Infinity';
  return e < -MAX_EXPONENT ? '0e+0' : toText(x, shift);
}

// Return null if the result of a random test is correct, or a description of the test if not.
function runTest(Decimal, operation) {
  var before, code, expected, isCorrect, result, settings,
    p = chance(0.5) ? randomInt(1, 12) : randomInt(1, 60),
    rm = randomInt(0, 8),
    test = operation(p, rm),
    shift = test.scale && chance(0.25) ? randomShift(test.scale == 'first' ? test.args.slice(0, 1) : test.args) : 0,
    args = test.args.map(function (x, i) { return toText(x, i && test.scale == 'first' ? 0 : shift); });

  function describe(values) {
    return values.map(function (x) { return x.s + ' ' + x.e + ' ' + x.d; }).join();
  }

  settings = Object.assign({ precision: test.precision || p, rounding: rm }, test.settings);
  Decimal.set(Object.assign({ defaults: true }, settings));

  expected = typeof test.expected == 'string' ? test.expected
    : applyLimits(test.expected, test.scale == 'none' ? 0 : shift);

  try {
    result = args.map(function (x) { return new Decimal(x); });
    before = describe(result);
    code = Function('Decimal', 'args', 'x', 'y', 'z', 'return ' + test.code);
    code = [code(Decimal, result, result[0], result[1], result[2]), result];
    result = code[0] instanceof Decimal ? code[0].toExponential().replace('-0e', '0e') : String(code[0]);
    isCorrect = test.check ? test.check(result) : result === expected;
    if (describe(code[1]) !== before) {
      isCorrect = false;
      result += ' and changed an argument';
    }
  } catch (e) {
    result = 'threw ' + e.message;
  }

  return isCorrect ? null : '  Decimal.set(' + toCode(settings) + ')\n  args = ' + toCode(args) +
    '.map(function (x) { return new Decimal(x); })\n  x = args[0], y = args[1], z = args[2]\n  ' + test.code +
    '\n    decimal.js ' + result + '\n    expected   ' + expected;
}

function fail(message) {
  console.error('exactTest: ' + message);
  process.exit(1);
}

function parseOptions() {
  var options, parsed,
    definitions = {
      number: { type: 'string', short: 'n', default: '10000' },
      seed: { type: 'string', short: 's', default: '' + Math.floor(Math.random() * 1e6) },
      show: { type: 'string', default: '3' },
      file: { type: 'string', default: path.join(__dirname, '../../decimal.js') },
      help: { type: 'boolean', short: 'h' }
    };

  try {
    parsed = util.parseArgs({ options: definitions, allowPositionals: true });
  } catch (e) {
    fail(e.message);
  }
  options = parsed.values;

  if (options.help) {
    console.log('Usage: node exactTest [operation]... [options]\n\nThe operations are: ' +
      Object.keys(OPERATIONS).join(' ') + '\nIf no operation is given they are all tested.\n\nOptions:\n' +
      '  -n, --number  number of tests of each operation (10000)\n' +
      '  -s, --seed    repeat the tests of an earlier run that had the same operations and number\n' +
      '      --show    number of failures to show for each operation (3)\n' +
      '      --file    decimal.js or decimal.mjs\n' +
      '  -h, --help    show this');
    process.exit(0);
  }

  options.operations = parsed.positionals.length ? parsed.positionals : Object.keys(OPERATIONS);
  options.operations.forEach(function (name) {
    if (!Object.hasOwn(OPERATIONS, name)) fail('unknown operation: ' + name);
  });
  ['number', 'seed', 'show'].forEach(function (name) {
    if (!/^\d+$/.test(options[name])) fail('invalid ' + name + ': ' + options[name]);
    options[name] = +options[name];
  });
  options.file = path.resolve(options.file);
  if (!fs.existsSync(options.file)) fail('file not found: ' + options.file);
  return options;
}

function main() {
  var options = parseOptions();

  import(url.pathToFileURL(options.file)).then(function (module) {
    var start = Date.now();

    seed = options.seed;
    console.log(path.basename(options.file) + ': ' + options.number + ' tests of each operation, seed ' + seed);

    options.operations.forEach(function (name) {
      var failure, i,
        wrong = 0;

      for (i = 0; i < options.number; i++) {
        failure = runTest(module.default, OPERATIONS[name]);
        if (failure && wrong++ < options.show) console.log(failure);
      }
      if (wrong) process.exitCode = 1;
      console.log(name.padEnd(13) + (options.number + '').padStart(10) + ' tests, ' + wrong + ' wrong');
    });

    console.log(Math.round((Date.now() - start) / 1e3) + ' seconds');
  });
}


main();
