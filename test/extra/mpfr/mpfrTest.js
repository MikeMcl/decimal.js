/*
 * Compare the results of decimal.js with those of the C library MPFR, for random values.
 *
 * MPFR is called through a library built from shim.zig. See README.md in the parent directory for what is required.
 *
 *   node mpfrTest
 *   node mpfrTest asin acos atan
 *   node mpfrTest sin -n 1000000 -j 8
 *   node mpfrTest ln -p 20 -r 4 --file ../../../decimal.mjs
 *   node mpfrTest div -e 100
 *   node mpfrTest -n 1000000 --write
 *   node mpfrTest --help
 *
 * Half of the arguments are random and half are chosen so that the result is at or very close to a value with few
 * digits, as that is where incorrect rounding is most likely. For the algebraic functions, `pow` and the logarithms to
 * a base, some of the latter give an exact result.
 *
 * About one in a thousand of the random arguments has an extreme exponent, unless the range of the exponents is set by
 * the -e option. MPFR can't calculate some of those results: see limitations.md.
 *
 * The failures reported are those where the results differ, and those where only MPFR fails and not for a reason in
 * KNOWN_LIMITS. They are shown on the console, or if the -w option is used they are added to the file mpfrFailures.txt.
 */

var fs = require('fs'),
  path = require('path'),
  threads = require('worker_threads'),
  url = require('url'),
  util = require('util'),

  // The number of tests for which MPFR is called each time.
  BATCH = 5000,

  FAILURES = path.join(__dirname, 'mpfrFailures.txt'),

  // The errors of shim.zig that are only counted, not reported.
  KNOWN_LIMITS = ['OutOfExponentRange', 'TooManyBits'],

  // For each function of one argument:
  //   args     the least and greatest exponent of a random argument x
  //   extreme  the same, for the few that are extreme
  //   signed   1 if x may be negative
  //   results  the least and greatest y for which f(x) = y is used to find a value of x
  //   inverse  returns the MPFR function, and its arguments, that give x from y
  //   degree   the degree of a root, for which x is exact if it has this many times as many digits as y
  //   limit    the greatest exponent that the -e option can use, if that isn't the greatest in `extreme`
  //
  // decimal.js can't calculate sin, cos or tan of larger values, as that needs more digits of pi than it has. With a
  // larger argument, the result of sinh, cosh or exp is always zero or Infinity, and MPFR would be very slow for tanh.
  FUNCTIONS = {
    sin:   { args: [-99, 99], extreme: [-9e15, 99], limit: 900, signed: 1, results: [-1, 1], inverse: inverse('asin') },
    cos:   { args: [-99, 99], extreme: [-9e15, 99], limit: 900, signed: 1, results: [-1, 1], inverse: inverse('acos') },
    tan:   { args: [-99, 99], extreme: [-9e15, 99], limit: 900, signed: 1, results: [-10, 10], inverse: inverse('atan') },
    asin:  { args: [-99, -1], extreme: [-9e15, -1], signed: 1, results: [-1.57, 1.57], inverse: inverse('sin') },
    acos:  { args: [-99, -1], extreme: [-9e15, -1], signed: 1, results: [0, 3.14], inverse: inverse('cos') },
    atan:  { args: [-99, 99], extreme: [-9e15, 9e15], signed: 1, results: [-1.57, 1.57], inverse: inverse('tan') },
    sinh:  { args: [-99, 7], extreme: [-9e15, 9e15], limit: 16, signed: 1, results: [-10, 10], inverse: inverse('asinh') },
    cosh:  { args: [-99, 7], extreme: [-9e15, 9e15], limit: 16, signed: 1, results: [1, 10], inverse: inverse('acosh') },
    tanh:  { args: [-99, 2], extreme: [-9e15, 9e15], limit: 3, signed: 1, results: [-1, 1], inverse: inverse('atanh') },
    asinh: { args: [-99, 99], extreme: [-9e15, 9e15], signed: 1, results: [-10, 10], inverse: inverse('sinh') },
    acosh: { args: [0, 99], extreme: [0, 9e15], results: [0, 10], inverse: inverse('cosh') },
    atanh: { args: [-99, -1], extreme: [-9e15, -1], signed: 1, results: [-10, 10], inverse: inverse('tanh') },
    exp:   { args: [-99, 7], extreme: [-9e15, 9e15], limit: 16, signed: 1, results: [0, 10], inverse: inverse('ln') },
    ln:   { args: [-99, 99], extreme: [-9e15, 9e15], results: [-10, 10], inverse: inverse('exp') },
    log10: { args: [-99, 99], extreme: [-9e15, 9e15], results: [-999, 999], inverse: powerOf('10') },
    log2:  { args: [-99, 99], extreme: [-9e15, 9e15], results: [-999, 999], inverse: powerOf('2') },
    sqrt:  { args: [-99, 99], extreme: [-9e15, 9e15], results: [0, 10], degree: 2, inverse: toPower('2') },
    cbrt:  { args: [-99, 99], extreme: [-9e15, 9e15], signed: 1, results: [-10, 10], degree: 3, inverse: toPower('3') },

    // These have two arguments.
    rootn: { random: randomRootn, hard: hardRootn },
    atan2: { random: randomAtan2, hard: hardAtan2 },
    hypot: { random: randomHypot, hard: hardHypot },
    div:   { random: randomDiv, hard: hardDiv },
    pow:   { random: randomPow, hard: hardPow },
    log:   { random: randomLog, hard: hardLog }
  },

  // Set by `work`. If the -e option is used, `exponents` is the least and greatest exponent for the current function.
  exponents, mpfr, random;


function inverse(name) {
  return function (y) { return [name, y]; };
}

function powerOf(base) {
  return function (y) { return ['pow', base, y]; };
}

function toPower(n) {
  return function (y) { return ['pow', y, n]; };
}


// ---------------------------------------- Random values ----------------------------------------- //


// Return a function that returns pseudo-random numbers in the range [0, 1). This is the mulberry32 generator.
function createRandom(seed) {
  return function () {
    var t = seed = seed + 0x6d2b79f5 | 0;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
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

// Return from 1 to `max` random digits, of which the first isn't 0.
function randomDigits(max) {
  var digits = '' + randomInt(1, 9),
    count = randomInt(1, max);
  while (digits.length < count) digits += randomInt(0, 9);
  return digits;
}

// Return digits for a result, up to one more than the precision. A third of them are half way between rounded values.
function resultDigits(pr) {
  var digits;
  if (chance(0.67)) return randomDigits(pr + 1);
  digits = randomDigits(1);
  while (digits.length < pr) digits += randomInt(0, 9);
  return digits + '5';
}

// Return d.ddde+x, where `e` is the exponent of the first digit.
function toText(negative, digits, e) {
  return (negative ? '-' : '') + digits[0] + (digits.length > 1 ? '.' + digits.slice(1) : '') + 'e' + e;
}

// The exponent is from `minE` to `maxE`, unless the -e option is used.
function randomValue(minE, maxE, signed, maxDigits) {
  return toText(signed && chance(0.5), randomDigits(maxDigits || 40),
    exponents ? randomExponent() : randomInt(minE, maxE));
}

// Return an exponent from the range set by the -e option.
function randomExponent() {
  var min = BigInt(exponents[0]),

    // A random number has only 32 bits, which is too few for the widest range.
    r = (BigInt(randomInt(0, 0xffffffff)) << 32n) + BigInt(randomInt(0, 0xffffffff));

  return Number(min + (r * (BigInt(exponents[1]) - min + 1n) >> 64n));
}

// Return the exponent of the first non-zero digit of `text`, or NaN if there isn't one.
function exponentOf(text) {
  var parts = text.split('e'),
    digits = parts[0].replace('-', ''),
    first = digits.replace('.', '').search(/[1-9]/);
  return first < 0 ? NaN : (digits + '.').indexOf('.') - 1 - first + +(parts[1] || 0);
}

// Return an exponent of any length from `min` to `max`.
function extremeExponent(min, max) {
  var e;
  do e = Math.floor(Math.pow(10, random() * 16)) * pick([-1, 1]); while (e < min || e > max);
  return e;
}

// Return the value `m` * 10^`e`, where `m` is a BigInt.
function scaled(m, e) {
  return m + 'e' + e;
}


// ------------------------------------------ Arguments ------------------------------------------- //


// The functions below return either the arguments for a test or, if a value from MPFR is needed first, an object:
//   call    the name of the MPFR function and its arguments
//   digits  the number of digits to which its result is to be rounded
//   then    a function that is passed the result, and which also returns either arguments or such an object


// Return the part of `range` that can be used for the exponents of the arguments of `fn`, or null if there is none.
function limitRange(fn, range) {
  var f = FUNCTIONS[fn],
    min = f.extreme ? Math.max(range[0], f.extreme[0]) : range[0],
    max = f.extreme ? Math.min(range[1], f.limit || f.extreme[1]) : range[1];
  return min > max ? null : [min, max];
}

// Whether the exponents of the arguments are in the range set by the -e option. It doesn't apply to the degree of a
// root or to the power for `pow`.
function inRange(fn, args) {
  return args.every(function (arg, i) {
    var e = exponentOf(arg);
    return i == 1 && (fn == 'rootn' || fn == 'pow') || e >= exponents[0] && e <= exponents[1];
  });
}

function randomArgs(fn) {
  var args, min, max,
    f = FUNCTIONS[fn],
    extreme = !exponents && chance(0.001);
  if (f.random) {
    args = f.random();
    if (extreme) args[0] = args[0].replace(/e.*/, 'e' + extremeExponent(-9e15, 9e15));
    return args;
  }
  if (extreme) return [toText(f.signed && chance(0.5), randomDigits(40), extremeExponent(f.extreme[0], f.extreme[1]))];
  min = f.args[0];
  max = f.args[1];

  // Use a small range of exponents for half of the values, as otherwise most are extreme.
  if (chance(0.5)) {
    min = Math.max(min, -3);
    max = Math.min(max, 3);
  }
  return [randomValue(min, max, f.signed)];
}

// Return x rounded to a random number of digits, where f(x) has at most `pr` + 1 digits.
function hardArgs(fn, pr) {
  var y,
    f = FUNCTIONS[fn];
  if (f.hard) return f.hard(pr);
  do {
    y = chance(0.1) ? '' + randomInt(Math.ceil(f.results[0]), Math.floor(f.results[1]))
      : toText(chance(0.5), resultDigits(pr), randomInt(-5, 0));
  } while (+y < f.results[0] || +y > f.results[1]);

  return {
    call: f.inverse(y),
    digits: f.degree && chance(0.5) ? f.degree * (pr + 1) : randomInt(1, pr + 60),
    then: function (x) { return [x]; }
  };
}

function randomRootn() {
  var n = chance(0.7) ? randomInt(1, 20) : +randomDigits(9);
  return [randomValue(-99, 99, n % 2 == 1), '' + n];
}

function hardRootn(pr) {
  var n = '' + (chance(0.7) ? randomInt(1, 10) : randomInt(1, 300)),
    y = toText(n % 2 == 1 && chance(0.5), resultDigits(pr), randomInt(-5, 5));
  return {
    call: ['pow', y, n],

    // Half of those of a low degree are exact.
    digits: n <= 10 && chance(0.5) ? n * (pr + 1) : randomInt(1, pr + 60),
    then: function (x) { return [x, n]; }
  };
}

function randomAtan2() {
  return [randomValue(-30, 30, true), randomValue(-30, 30, true)];
}

function hardAtan2(pr) {

  // A tiny quotient with a run of zeros in its digits, unless it is recurring.
  if (chance(0.5)) {
    return [
      toText(chance(0.5), randomDigits(3) + '0'.repeat(randomInt(0, 60)) + randomInt(1, 9), randomInt(-60, -5)),
      pick(['1', '2', '3', '5', '7'])
    ];
  }
  return {
    call: ['tan', toText(chance(0.5), '1' + randomDigits(pr), randomInt(-5, 0))],
    digits: randomInt(1, pr + 60),
    then: function (y) { return [y, '1']; }
  };
}

// Return values with similar exponents, as otherwise the smaller has little effect on the result.
function randomHypot() {
  var e = exponents ? randomExponent() : randomInt(-30, 30);

  function value() {
    var x = toText(chance(0.5), randomDigits(40), e + randomInt(-5, 5));
    return exponents && !inRange('hypot', [x]) ? randomValue(0, 0, true) : x;
  }

  return [value(), value()];
}

// Return the sides of a right-angled triangle where all three are integers, or are very close to it.
function hardHypot(pr) {
  var max = Math.ceil(pr / 2),
    m = BigInt(randomDigits(max)),
    n = BigInt(randomDigits(max)),
    k = BigInt(pick([1, 5, 25, randomDigits(3)])),
    e = randomInt(-30, 30),
    x = k * (m * m - n * n),
    y = k * 2n * m * n,
    zeros = randomInt(1, 60);
  if (chance(0.5)) return [scaled(x, e), scaled(y, e)];
  return [scaled(x * 10n ** BigInt(zeros) + BigInt(pick([-1, 1])), e - zeros), scaled(y, e)];
}

function randomDiv() {
  return [randomValue(-99, 99, true), randomValue(-99, 99, true)];
}

// Return x and y where x / y has at most `pr` + 1 digits, or is very close to a value that has.
function hardDiv(pr) {
  var y = BigInt(randomDigits(40)),
    x = BigInt(resultDigits(pr)) * y,
    e = randomInt(-30, 30),
    zeros = randomInt(0, 60);
  if (chance(0.5)) x = x * 10n ** BigInt(zeros) + BigInt(pick([-1, 1]));
  return [scaled(chance(0.5) ? -x : x, e), scaled(chance(0.5) ? -y : y, randomInt(-30, 30))];
}

function randomPow() {
  var y,
    x = randomValue(-5, 5, false, 10),
    parts = x.split('e');
  if (chance(0.75) || +x == 1) return [x, '' + randomInt(-500, 500) / 10];

  // A result whose exponent has up to 9 digits, or a few with up to 16. MPFR's limit on Windows is about 3.2e8.
  // The exponent of x may be too large for a number.
  y = Math.pow(10, random() * (!exponents && chance(0.01) ? 15.9 : 8.5)) / (Math.log10(+parts[0]) + +parts[1]);
  return [x, (chance(0.5) ? -y : y).toExponential(randomInt(0, 16))];
}

// Return x and y where x^y is exact, or is very close to a value with at most `pr` + 2 digits.
function hardPow(pr) {
  var q, s, target, y,
    u = random();
  if (chance(0.15)) {
    s = exactPower();
    return [s.power(s.q), s.fraction];
  }
  if (chance(0.15)) {
    q = pick([1, 2, 4, 5, 8, 10]);
    return [scaled(BigInt(resultDigits(pr)) ** BigInt(q), randomInt(-20, 20) * q), '' + 1 / q];
  }
  y = u < 0.4 ? '' + (randomInt(-500, 500) / 10 || 1)
    : u < 0.7 ? '' + randomInt(1, Math.pow(10, randomInt(1, 6)))

    // An integer too large for the integer path, or a large value with a fraction part.
    : u < 0.9 ? '' + (2n ** 53n + BigInt(randomDigits(18)))
    : randomDigits(10) + '.' + randomInt(0, 9) + randomDigits(9);
  if (y[0] != '-' && chance(0.5)) y = '-' + y;

  target = toText(false, randomDigits(pr + 1) + (chance(0.5) ? '5' : ''), randomInt(-20, 20));

  // Find x from target^(1 / y).
  return {
    call: ['div', '1', y],
    digits: pr + 100,
    then: function (power) {
      return {
        call: ['pow', target, power],
        digits: randomInt(pr + 10, pr + 50),
        then: function (x) {

          // A negative x with an odd integer y.
          return [/^-?\d*[13579]$/.test(y) && chance(0.5) ? '-' + x : x, y];
        }
      };
    }
  };
}

function randomLog() {
  return [randomValue(-99, 99, false), randomBase()];
}

function randomBase() {
  var base;
  do base = randomValue(-3, 3, false, 20); while (+base == 1);
  return base;
}

// Return x and base where log(x, base) is exact, or is very close to a value with at most `pr` + 1 digits.
function hardLog(pr) {
  var base, s;
  if (chance(0.25)) {
    s = exactPower();
    return [s.power(s.p) || s.power(-s.p), s.power(s.q)];
  }
  base = randomBase();
  return {
    call: ['pow', base, toText(chance(0.5), randomDigits(pr + 1), randomInt(-5, 2))],
    digits: randomInt(pr + 10, pr + 50),
    then: function (x) { return [x, base]; }
  };
}

// Return p, q, the text of the fraction p / q, which is a terminating decimal, and a function that returns the text of
// a certain value to the power of the integer n, or null if that isn't a terminating decimal.
function exactPower() {
  var s = pick(['2e0', '3e0', '5e0', '7e0', '11e0', '12e0', '15e-1', '5e-1', '25e-1', '2e-1', '11e-1', '3e-2',
      '137e-1']),
    m = +s.split('e')[0],
    e = +s.split('e')[1],
    p = randomInt(1, 60) * pick([-1, 1]),
    q = pick([1, 2, 4, 5, 8, 10, 16, 20, 25, 50]);
  return {
    p: p,
    q: q,
    fraction: '' + p / q,
    power: function (n) {
      if (n > 0) return scaled(BigInt(m) ** BigInt(n), e * n);

      // 1 / m = (100 / m) / 100
      return 100 % m ? null : scaled(BigInt(100 / m) ** BigInt(-n), (e + 2) * n);
    }
  };
}


// --------------------------------------------- MPFR --------------------------------------------- //


// Return a function that returns the results of MPFR function `fn` for `tests`, an array of { args, pr, rm }.
function loadMpfr() {
  var batch, koffi, library;

  try {
    koffi = require('koffi');
  } catch (e) {
    throw Error('Koffi is needed: run `npm install` in ' + __dirname);
  }

  library = process.platform == 'win32' ? 'bin/shim' : 'lib/libshim';
  try {
    library = koffi.load(path.join(__dirname, 'zig-out', library + koffi.extension));
  } catch (e) {
    throw Error('Could not load the library: run `zig build` in ' + __dirname + '\n' + e.message);
  }

  batch = library.func('int32_t mpfr_batch(const char *name, uint32_t count, const uint8_t *arguments, ' +
    'const uint32_t *precisions, const uint8_t *roundings, _Out_ uint8_t *output, uint32_t output_size)');

  return function (fn, tests) {
    var args = [],
      precisions = new Uint32Array(tests.length),
      roundings = new Uint8Array(tests.length),
      size = 0,
      length, output;

    tests.forEach(function (test, i) {
      args.push.apply(args, test.args);
      precisions[i] = test.pr;
      roundings[i] = test.rm;

      // The digits, and enough for the signs, the point, the exponent and the line feed.
      size += test.pr + 32;
    });

    output = Buffer.allocUnsafe(size);
    args = Buffer.from(args.join('\0') + '\0', 'latin1');
    length = batch(fn, tests.length, args, precisions, roundings, output, size);
    if (length < 0) throw Error('mpfr_batch failed for ' + fn);
    return output.latin1Slice(0, length - 1).split('\n');
  };
}

// Whether `result` is the name of an error in shim.zig rather than a value.
function isError(result) {
  return /^[A-Z]\w*$/.test(result) && result != 'NaN' && result != 'Infinity';
}


// ------------------------------------------- The tests ------------------------------------------ //


function createTests(fn, count, options) {
  var i,
    tests = [];

  for (i = 0; i < count; i++) {
    tests.push({
      pr: options.precision || randomInt(1, options.max),
      rm: options.rounding == null ? randomInt(0, 8) : options.rounding
    });
    tests[i].args = i % 2 ? hardArgs(fn, tests[i].pr) : randomArgs(fn);
  }

  // Call MPFR for the values that are needed to complete the arguments, until there are none.
  for (;;) {
    var groups = {};

    tests.forEach(function (test) {
      var name = test.args.call && test.args.call[0];
      if (name) (groups[name] = groups[name] || []).push(test);
    });
    if (!Object.keys(groups).length) break;

    Object.keys(groups).forEach(function (name) {
      mpfr(name, groups[name].map(function (test) {
        return { args: test.args.call.slice(1), pr: test.args.digits, rm: randomInt(0, 8) };
      })).forEach(function (result, i) {
        var test = groups[name][i];
        test.args = /\d/.test(result) ? test.args.then(result) : randomArgs(fn);
      });
    });
  }

  if (exponents) {
    tests.forEach(function (test) {
      if (!inRange(fn, test.args)) test.args = randomArgs(fn);
    });
  }
  return tests;
}

// Return the arguments for decimal.js. They are strings, apart from the degree of a root.
function jsArgs(fn, test) {
  return fn == 'rootn' ? [test.args[0], +test.args[1]] : test.args;
}

// Return the code that repeats a test.
function toCode(fn, test) {
  var args = jsArgs(fn, test).map(function (arg) { return typeof arg == 'string' ? "'" + arg + "'" : arg; });
  return 'Decimal.set({ precision: ' + test.pr + ', rounding: ' + test.rm + ' }).' + fn + '(' + args.join(', ') + ')';
}

function calculate(Decimal, fn, test) {
  var result;

  Decimal.set({ precision: test.pr, rounding: test.rm, defaults: true });
  try {
    result = Decimal[fn].apply(Decimal, jsArgs(fn, test)).toExponential();
  } catch (e) {
    result = 'threw ' + e.message;
  }
  return Decimal.precision === test.pr && Decimal.rounding === test.rm &&
    Decimal.minE === -9e15 && Decimal.maxE === 9e15 ? result : result + ' and changed the settings';
}

// Run the tests in a worker thread, sending a message with the failures and the progress made after each batch.
function work(options) {
  random = createRandom(options.seed);
  mpfr = loadMpfr();

  return import(url.pathToFileURL(options.file)).then(function (module) {
    options.functions.forEach(function (fn) {
      var tests,
        shown = { wrong: 0, failed: 0 },
        total = { fn: fn, done: 0, wrong: 0, failed: 0 };

      exponents = options.exponent && limitRange(fn, options.exponent);

      while (total.done < options.number) {
        var failures = [];
        tests = createTests(fn, Math.min(BATCH, options.number - total.done), options);

        mpfr(fn, tests).forEach(function (wanted, i) {
          var actual = calculate(module.default, fn, tests[i]),
            kind = isError(wanted) ? 'failed' : 'wrong';

          // The sign of zero is not compared, as for log(1, 0.5) it depends on how the result is calculated.
          if (actual == wanted || /^-?0e/.test(actual) && /^-?0e/.test(wanted)) return;

          total[kind]++;
          if (kind == 'failed' && (KNOWN_LIMITS.includes(wanted) || /^threw/.test(actual))) return;

          if (options.write || shown[kind]++ < options.show) {
            failures.push({ code: toCode(fn, tests[i]), actual: actual, wanted: wanted });
          }
        });

        total.done += tests.length;
        threads.parentPort.postMessage({ total: total, failures: failures });
      }
    });
  });
}


// --------------------------------------- Start the threads -------------------------------------- //


// Return the least and greatest exponent from text such as '100', for -100 to 100, or '-5:20'.
function parseRange(text) {
  var parts = /^(?:(-?\d+(?:e\d+)?):)?(-?\d+(?:e\d+)?)$/.exec(text) || [],
    max = +parts[2],
    min = parts[1] == null ? -max : +parts[1];

  if (!(min <= max && min >= -9e15 && max <= 9e15)) fail('invalid exponent: ' + text);
  return [min, max];
}

function parseOptions() {
  var i, names, options, parsed,
    args = process.argv.slice(2),
    definitions = {
      number: { short: 'n', value: 100000, min: 1, help: 'number of tests of each function' },
      jobs: { short: 'j', value: 4, min: 1, help: 'number of threads' },
      precision: { short: 'p', min: 1, help: 'use only this precision' },
      max: { short: 'm', value: 60, min: 1, help: 'otherwise use a precision of 1 to this' },
      rounding: { short: 'r', min: 0, max: 8, help: 'use only this rounding mode, 0 to 8' },
      exponent: { short: 'e', help: 'use arguments with exponents in this range: 100 (for -100 to 100) or -5:20' },
      seed: { short: 's', min: 0, help: 'repeat the tests of an earlier run that had the same options' },
      show: { value: 3, min: 0, help: 'number of failures to show for each function and thread' },
      write: { short: 'w', type: 'boolean', help: 'add all failures to mpfrFailures.txt instead of showing them' },
      file: { value: path.join(__dirname, '../../../decimal.js'), help: 'decimal.js or decimal.mjs' },
      help: { short: 'h', type: 'boolean', help: 'show this' }
    };

  Object.keys(definitions).forEach(function (name) {
    if (!definitions[name].type) definitions[name].type = 'string';
  });

  // Join a range to its option, as `parseArgs` doesn't allow a separate value that starts with a minus sign.
  i = args.findIndex(function (arg) { return arg == '-e' || arg == '--exponent'; });
  if (i >= 0 && /^-\d/.test(args[i + 1])) args.splice(i, 2, '--exponent=' + args[i + 1]);

  try {
    parsed = util.parseArgs({
      args: args,
      allowPositionals: true,
      options: Object.fromEntries(Object.entries(definitions).map(function (entry) {
        var option = { type: entry[1].type };
        if (entry[1].short) option.short = entry[1].short;
        return [entry[0], option];
      }))
    });
  } catch (e) {
    fail(e.message);
  }

  names = parsed.positionals.length ? parsed.positionals : ['all'];
  if (parsed.values.help) {
    console.log('Usage: node mpfrTest [function]... [options]\n\nThe functions are: ' +
      Object.keys(FUNCTIONS).join(' ') + '\nIf no function is given, or "all", they are all tested.\n\nOptions:');
    Object.keys(definitions).forEach(function (name) {
      var option = definitions[name];
      console.log('  ' + (option.short ? '-' + option.short + ', ' : '    ') + ('--' + name).padEnd(13) + option.help +
        (typeof option.value == 'number' ? ' (' + option.value + ')' : ''));
    });
    process.exit(0);
  }

  names.forEach(function (name) {
    if (name != 'all' && !Object.hasOwn(FUNCTIONS, name)) fail('unknown function: ' + name);
  });
  options = { functions: names.includes('all') ? Object.keys(FUNCTIONS) : names };

  Object.keys(definitions).forEach(function (name) {
    var option = definitions[name],
      value = parsed.values[name];
    if (value == null) {
      options[name] = option.value;
    } else if (option.min == null) {
      options[name] = value;
    } else {
      options[name] = +value;
      if (!/^\d+$/.test(value) || +value < option.min || +value > option.max) fail('invalid ' + name + ': ' + value);
    }
  });
  options.file = path.resolve(options.file);
  if (!fs.existsSync(options.file)) fail('file not found: ' + options.file);
  if (options.seed == null) options.seed = Math.floor(Math.random() * 1e6);

  if (options.exponent != null) {
    options.exponent = parseRange(options.exponent);
    options.functions = options.functions.filter(function (fn) {
      var f = FUNCTIONS[fn],
        message = fn + ' can only be tested with exponents from ';
      if (limitRange(fn, options.exponent)) return true;
      message += f.extreme[0] + ' to ' + (f.limit || f.extreme[1]);
      if (!names.includes('all')) fail(message);
      console.log('Skipping ' + fn + ': ' + message);
    });
  }
  return options;
}

function fail(message) {
  console.error('mpfrTest: ' + message);
  process.exit(1);
}

function main() {
  var i, options, start,
    collected = {},
    failed = false,
    newFailures = 0,
    progress = [],
    running = 0,
    tty = process.stdout.isTTY;

  options = parseOptions();

  // Each thread loads it, but only show an error once.
  try {
    loadMpfr();
  } catch (e) {
    fail(e.message);
  }

  function clearLine() {
    if (tty) process.stdout.write('\r' + ' '.repeat(60) + '\r');
  }

  function sum(property, fn) {
    return progress.reduce(function (sum, totals) {
      return Object.values(totals).reduce(function (sum, total) {
        return !fn || total.fn == fn ? sum + total[property] : sum;
      }, sum);
    }, 0);
  }

  // Show the failures or, if the -w option is used, add them to the file, apart from any that are already there.
  function report(failures) {
    if (options.write) {
      failures = failures.map(function (failure) {
        return failure.code + '  // ' + failure.actual + '  MPFR: ' + failure.wanted;
      }).filter(function (line) {
        return !collected[line] && (collected[line] = true);
      });
      if (failures.length) fs.appendFileSync(FAILURES, failures.join('\n') + '\n');
      newFailures += failures.length;
    } else if (failures.length) {
      clearLine();
      failures.forEach(function (failure) {
        console.log('  ' + failure.code + '\n    decimal.js ' + failure.actual + '\n    MPFR       ' + failure.wanted);
      });
    }
  }

  function onMessage(totals, message) {
    var done;
    totals[message.total.fn] = message.total;
    report(message.failures);
    if (tty) {
      done = sum('done');
      process.stdout.write('\r' + done + ' tests, ' + Math.round(done / (Date.now() - start) * 1e3) + ' per second ');
    }
  }

  function onExit(code) {
    if (code) failed = true;
    if (--running) return;
    clearLine();
    options.functions.forEach(function (fn) {
      var done = sum('done', fn),
        notDone = sum('failed', fn),
        range = options.exponent && limitRange(fn, options.exponent),
        wrong = sum('wrong', fn);
      if (wrong || done < options.number) failed = true;
      console.log(fn.padEnd(6) + (done + '').padStart(10) + ' tests, ' + wrong + ' wrong' +
        (notDone ? ', ' + notDone + ' that MPFR failed to calculate' : '') +
        (range && '' + range != options.exponent ? ' (exponents ' + range.join(' to ') + ')' : ''));
    });
    if (newFailures) console.log('Added ' + newFailures + ' failures to ' + path.basename(FAILURES));
    console.log(Math.round((Date.now() - start) / 1e3) + ' seconds');
    process.exitCode = failed ? 1 : 0;
  }

  if (options.write && fs.existsSync(FAILURES)) {
    fs.readFileSync(FAILURES, 'utf8').split(/\r?\n/).forEach(function (line) { collected[line] = true; });
  }

  options.jobs = Math.min(options.jobs, options.number);
  console.log(path.basename(options.file) + ' with MPFR: ' + options.number + ' tests of each function, ' +
    options.jobs + ' threads, ' + (options.exponent ? 'exponents ' + options.exponent.join(' to ') + ', ' : '') +
    'seed ' + options.seed);
  start = Date.now();

  for (i = 0; i < options.jobs; i++) {
    progress.push({});
    running++;
    new threads.Worker(__filename, {
      workerData: Object.assign({}, options, {
        number: Math.floor(options.number / options.jobs) + (i < options.number % options.jobs ? 1 : 0),
        seed: options.seed * 1000 + i
      })
    })
      .on('message', onMessage.bind(null, progress[i]))
      .on('error', function (e) { clearLine(); console.error(e.message); })
      .on('exit', onExit);
  }
}


if (threads.isMainThread) main();
else work(threads.workerData);
