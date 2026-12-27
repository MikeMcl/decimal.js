// Tests that a calculation never changes a constructor or its operands, so that it cannot leave
// either in an invalid state, however it ends, and that both can be frozen.
if (typeof T === 'undefined') require('../setup');

T('robustness', function () {
  var D, i, j, key, manyDigits, narrow, one, ref, x,
    t = T.assert,
    settings = { defaults: true, precision: 20, rounding: 4 },

    // One or more calls of each method that does more than one operation, as [x, method, y].
    calls = [
      ['2.5', 'acos'], ['0.3', 'acos'], ['2.5', 'acosh'], ['0.3', 'asin'], ['0.3', 'asinh'],
      ['2.5', 'atan'], ['0.3', 'atanh'], ['2.5', 'cbrt'], ['2.5', 'cos'], ['1e-20', 'cos'],
      ['2.5', 'cosh'], ['1e-20', 'cosh'], ['2.5', 'div', '0.7'], ['25', 'divToInt', '0.7'],
      ['2.5', 'eq', '2.6', '0.2'], ['2.5', 'exp'], ['2.5', 'ln'], ['1e2000000000000000', 'ln'],
      ['2.5', 'log'], ['2.5', 'log', '3'], ['8', 'log', '2'], ['2.5', 'minus', '0.7'],
      ['1e30', 'mod', '0.7'], ['1e3000', 'mod', '0.7'], ['2.5', 'plus', '0.7'], ['2.5', 'pow', '0.7'],
      ['2.5', 'pow', '-31'], ['6.25', 'pow', '0.5'], ['2.5', 'rootn', 5], ['2.5', 'sin'],
      ['1e-20', 'sin'], ['2.5', 'sinh'], ['2.5', 'sqrt'], ['2.5', 'tan'], ['0.3', 'tanh'],
      ['99', 'tanh'], ['2.5', 'times', '0.7'], ['2.5', 'toBinary'], ['2.5', 'toExponential', 0],
      ['2.5', 'toFixed', 0], ['0.3', 'toFraction'], ['0.3', 'toFraction', '7'],
      ['2.5', 'toNearest', '0.7'], ['2.5', 'toPrecision', 1]
    ],
    staticCalls = [
      ['atan2', '2.5', '-0.7'], ['atan2', '1e-30', '3'], ['atan2', '0', '-3'],
      ['hypot', '3', '4', '5'], ['sum', '3', '-4', '5'], ['random']
    ];

  // Convert the numeric strings of `c` to Decimals, optionally frozen.
  function toDecimals(c, isFrozen) {
    return c.map(function (v) {
      if (!/\d/.test(v) || typeof v != 'string' || /[a-z]{3}/.test(v)) return v;
      v = new D(v);
      if (isFrozen) Object.freeze(Object.freeze(v).d);
      return v;
    });
  }

  function call(c) {
    return c[0][c[1]](c[2], c[3]);
  }

  function staticCall(c) {
    return D[c[0]](c[1], c[2], c[3]);
  }

  // The settings, and a result that shows whether values are being rounded.
  function getState() {
    return [D.precision, D.rounding, D.minE, D.maxE, one.div(3), manyDigits.plus(one)].join();
  }

  // Call `fn` when there are `n` levels left before the stack overflows, and return true if it throws.
  function callNearOverflow(fn, c, n) {
    var isError = false;

    (function descend() {
      try {
        descend();
      } catch (e) {}

      if (--n === 0) {
        try {
          fn(c);
        } catch (e) {
          isError = true;
        }
      }
    })();

    return isError;
  }

  function testOverflow(fn, c) {
    var n, state,
      isValid = true;

    D = Decimal.clone(settings);
    one = new D(1);
    manyDigits = new D('1.23456789012345678901234');
    c = toDecimals(c);

    // V8 cannot recover from a stack overflow when it is compiling a regular expression, so make sure
    // that any used are already compiled.
    for (n = 0; n < 4; n++) fn(c);
    state = getState();

    // Stop when there is enough of the stack left for the call to succeed.
    for (n = 1; n < 200 && callNearOverflow(fn, c, n); n += 3) {
      if (getState() !== state) isValid = false;
    }

    // At least one of the calls must have failed for this to be a test.
    t(isValid && n > 1);
  }

  // Fill most of the stack first, as otherwise it would have to be filled for each call.
  callNearOverflow(function () {
    for (i = 0; i < calls.length; i++) testOverflow(call, calls[i]);
    for (i = 0; i < staticCalls.length; i++) testOverflow(staticCall, staticCalls[i]);
  }, 0, 500);

  // Check that the above was not itself ended by a stack overflow.
  T.assertEqual(calls.length + staticCalls.length, i + calls.length);

  // A frozen constructor, and frozen operands.

  function testFrozen(fn, c) {
    var expected;
    D = Decimal.clone(settings);
    expected = String(fn(toDecimals(c)));
    Object.freeze(D);
    T.assertEqual(expected, String(fn(toDecimals(c, true))));
  }

  for (i = 0; i < calls.length; i++) testFrozen(call, calls[i]);
  for (i = 0; i < staticCalls.length; i++) {
    if (staticCalls[i][0] != 'random') testFrozen(staticCall, staticCalls[i]);
  }

  // The remaining methods do not change a frozen operand either.
  D = Decimal.clone(settings);
  x = Object.freeze(new D('-12345.678'));
  Object.freeze(x.d);
  for (key in { abs: 1, ceil: 1, dp: 1, floor: 1, isInt: 1, neg: 1, round: 1, sd: 1, toBigInt: 1,
      toFormat: 1, toHex: 1, toJSON: 1, toNumber: 1, toOctal: 1, toString: 1, trunc: 1, valueOf: 1 }) {
    if (x[key]) T.assertEqual(String(new D('-12345.678')[key]()), String(x[key]()));
  }
  T.assertEqual('-12345.7', x.toDP(1).toString());
  T.assertEqual('-12000', x.toSD(2).toString());
  T.assertEqual('5', x.clamp(5, 7).toString());
  T.assertEqual('-12345.678', D.min(x, 3).toString());

  // The exponent range is only applied to the operands and the result, not to intermediate values.
  // The operands and results here are all less than 10 and at least 1, so have an exponent of 0.
  narrow = [
    ['6.3', 'acosh'], ['3.1', 'asinh'], ['4.7', 'atan'], ['6.3', 'cbrt'], ['1.7', 'cosh'],
    ['9.7', 'div', '3.1'], ['2.1', 'exp'], ['9.3', 'ln'], ['9.3', 'log', '3.1674'], ['8', 'log', '2'],
    ['9.7', 'mod', '3.3'], ['3.1', 'pow', '1.9335'], ['1.21', 'pow', '1.5'], ['1.7', 'pow', '3'],
    ['6.3', 'rootn', 5], ['1.7', 'sin'], ['1.7', 'sinh'], ['2', 'sqrt'], ['1.2', 'tan'],
    ['6.1', 'toNearest', '3.1']
  ];

  for (i = 0; i < narrow.length; i++) {
    for (j = 0; j < 9; j++) {
      if (narrow[i][1] == 'sin' && j != 0 && j != 2) continue;
      D = Decimal.clone({ defaults: true, precision: narrow[i][1] == 'sin' ? 1 : 25, rounding: j });
      ref = String(call(toDecimals(narrow[i])));
      D.set({ minE: 0, maxE: 0 });
      T.assertEqual(ref, String(call(toDecimals(narrow[i]))));
    }
  }

  D = Decimal.clone({ defaults: true, minE: 0, maxE: 0 });
  T.assertEqual('5', String(D.hypot(3, 4)));
  T.assertEqual('6', String(D.sum(9, 9, 9, -9, -9, -3)));
  T.assertEqual('2.1112158270654807747', String(D.atan2(5, -3)));
  T.assertEqual('3,1', String(new D(3).toFraction()));

  // An operand that is outside a range set after it was created.
  D = Decimal.clone({ defaults: true });
  one = new D('1e5');
  manyDigits = new D('1e-5');
  D.set({ minE: -3, maxE: 3 });
  T.assertEqual('Infinity', String(one.pow('0.5')));
  T.assertEqual('0', String(one.pow(-1)));
  T.assertEqual('0', String(manyDigits.pow('0.5')));
  T.assertEqual('1', String(one.tanh()));
  T.assertEqual('5', String(one.log()));

  // Objects which are not Decimals, but could be mistaken for one.
  function testObject(obj) {
    T.assertEqual(false, Decimal.isDecimal(obj));
    T.assertException(function () { new Decimal(obj); }, 'new Decimal(obj)');
    T.assertException(function () { new Decimal(1).plus(obj); }, 'plus(obj)');
  }

  testObject({ s: 1, e: 0, d: [5] });
  testObject({ toStringTag: '[object Decimal]', s: 1, e: 0, d: [5] });
  testObject({ toStringTag: '[object Decimal]', s: 1, e: 3, d: ['<img src=x onerror=alert(1)>'] });
  testObject({ toStringTag: '[object Decimal]', plus: 'x', s: 1, e: 0, d: [5] });

  // The tag is inherited.
  one = function () {};
  one.prototype = { toStringTag: '[object Decimal]', s: 1, e: 0, d: [5] };
  testObject(new one());

  Decimal.set({ defaults: true });

  // The string value of any other object, except an array, is used.
  one = { toString: function () { return '-1.5e-7'; } };
  T.assertEqual(false, Decimal.isDecimal(one));
  T.assertEqual('-1.5e-7', new Decimal(one).valueOf());
  T.assertEqual('0.85', new Decimal(1).plus({ toString: function () { return '-0.15'; } }).valueOf());
  T.assertEqual('7', new Decimal(new Number(7)).valueOf());
  T.assertEqual('255', new Decimal(new String('0xff')).valueOf());

  // The `value` property of the error is the invalid argument itself, not its string value.
  function testError(expected, value) {
    var err;
    try {
      new Decimal(value);
    } catch (e) {
      err = e;
    }
    T.assert(err instanceof Error);
    T.assertEqual('[DecimalError] Invalid argument: ' + expected, err.message);
    T.assert('value' in err);
    T.assert(err.value === value);
  }

  testError('', '');
  testError('1x', '1x');
  testError('-0x1_g', '-0x1_g');
  testError('null', 'null');
  testError('null', null);
  testError('undefined', void 0);
  testError('true', true);
  testError('[object Array]', [1]);
  testError('[object Object]', {});

  // The message shows the string value that was parsed, not the result of `valueOf`.
  testError('1x', {
    toString: function () { return '1x'; },
    valueOf: function () { return 5; }
  });

  if (typeof Symbol == 'function') testError('Symbol(1)', Symbol('1'));

  // Objects with no string value, which can be parsed from JSON. `String` throws a TypeError for them.
  testError('[object Object]', { toString: 1, valueOf: 1 });
  testError('[object Object]', JSON.parse('{"toString":1}'));
  testError('[object Object]', JSON.parse('{"toString":null,"valueOf":null}'));
  testError('[object Object]', JSON.parse('{"toStringTag":"[object Decimal]","valueOf":5}'));
  testError('[object Object]', JSON.parse('{"toStringTag":"[object Decimal]","toString":5}'));
  testError('[object Object]', Object.create(null));
  testError('[object Array]', JSON.parse('[{"toString":1}]'));
  testError('[object Array]', [1, null, new Decimal(2)]);

  // Arrays may be nested too deeply for `String`, or contain themselves.
  one = [];
  for (i = 0; i < 1e5; i++) one = [one];
  testError('[object Array]', one);
  one = [];
  one.push(one);
  testError('[object Array]', one);

  // An array, or any other object that holds a list of values or bytes, is not a valid value, even if
  // its string value is a number. Each of these holds just 7, if anything.
  function testList(name, value) {
    var x = new Decimal(5);

    testError('[object ' + name + ']', value);

    // As an argument of a method, or as an element of an array.
    [
      function () { Decimal(value); },
      function () { x.plus(value); },
      function () { x.times(value); },
      function () { x.pow(value); },
      function () { x.cmp(value); },
      function () { x.eq(5, value); },
      function () { x.clamp(1, value); },
      function () { x.toNearest(value); },
      function () { x.toFraction(value); },
      function () { x.toFixed(value); },
      function () { new Decimal(NaN).plus(value); },
      function () { new Decimal(0).times(value); },
      function () { Decimal.sqrt(value); },
      function () { Decimal.div(value, 2); },
      function () { Decimal.atan2(1, value); },
      function () { Decimal.sum(1, value); },
      function () { Decimal.max(1, value); },
      function () { Decimal.min(NaN, value); },
      function () { Decimal.hypot(value, 1); },
      function () { Decimal.sum([value]); },
      function () { Decimal.max([1, value]); },
      function () { Decimal.hypot([value]); }
    ].forEach(function (f) {
      T.assertException(f, f + ', where value is ' + Object.prototype.toString.call(value));
    });

    // Only an array can hold the values to use.
    ['hypot', 'max', 'min', 'sum'].forEach(function (method) {
      if (name == 'Array') T.assertEqual('7', Decimal[method](value).valueOf());
      else T.assertException(function () { Decimal[method](value); }, method + '(' + name + ')');
    });
  }

  testList('Array', [7]);
  testList('Array', ['7']);
  testList('Arguments', (function () { return arguments; })(7));

  // An object that inherits from an array, but is not one.
  one = Object.create([]);
  one.push(7);
  T.assertEqual('7', String(one));
  testList('Object', one);
  testList('Object', { length: 1, 0: 7 });

  if (typeof ArrayBuffer == 'function' && typeof DataView == 'function') {
    testList('ArrayBuffer', new ArrayBuffer(1));
    testList('DataView', new DataView(new ArrayBuffer(1)));
  }

  [
    typeof Int8Array == 'function' && Int8Array,
    typeof Uint8Array == 'function' && Uint8Array,
    typeof Uint8ClampedArray == 'function' && Uint8ClampedArray,
    typeof Int16Array == 'function' && Int16Array,
    typeof Uint16Array == 'function' && Uint16Array,
    typeof Int32Array == 'function' && Int32Array,
    typeof Uint32Array == 'function' && Uint32Array,
    typeof Float32Array == 'function' && Float32Array,
    typeof Float64Array == 'function' && Float64Array
  ].forEach(function (TypedArray) {
    if (TypedArray) testList(TypedArray.name, new TypedArray([7]));
  });

  if (typeof BigInt64Array == 'function') testList('BigInt64Array', new BigInt64Array([BigInt(7)]));
  if (typeof BigUint64Array == 'function') testList('BigUint64Array', new BigUint64Array([BigInt(7)]));

  // The string value of a Buffer is the text it holds.
  if (typeof Buffer == 'function') {
    one = Buffer.from('7');
    T.assertEqual('7', String(one));
    testList('Uint8Array', one);
  }

  if (typeof Set == 'function') testList('Set', new Set([7]));
  if (typeof Map == 'function') testList('Map', new Map([[7, 7]]));

  // The class of an array or a typed array can be anything.
  if (typeof Symbol == 'function' && Symbol.toStringTag) {
    one = new Float64Array([7]);
    Object.defineProperty(one, Symbol.toStringTag, { value: 'Vector' });
    testList('Vector', one);
    one = [7];
    one[Symbol.toStringTag] = 'Vector';
    testList('Vector', one);
  }

  // An error thrown by an object's own method is not replaced.
  one = new TypeError('x');
  try {
    new Decimal({ toString: function () { throw one; } });
    T.assert(false);
  } catch (e) {
    T.assert(e === one);
  }

  // An invalid argument of a method.
  one = [1];
  try {
    new Decimal(1).plus(one);
    T.assert(false);
  } catch (e) {
    T.assert(e.value === one);
  }

  one = JSON.parse('{"toString":1}');
  try {
    new Decimal(1).plus(one);
    T.assert(false);
  } catch (e) {
    T.assert(e.value === one);
  }

  if (typeof window == 'undefined') {

    // Freeze everything. Use a new copy of the library, as this affects all its constructors.
    i = require.resolve('../../decimal');
    ref = require.cache[i];
    delete require.cache[i];
    D = require('../../decimal');
    require.cache[i] = ref;
    T.assert(D !== Decimal);
    T.assert(Decimal.isDecimal(new D(1)));
    T.assertEqual('-1.23e-9', new Decimal(new D('-1.23e-9')).valueOf());
    T.assertEqual('NaN', new Decimal(new D(NaN)).valueOf());
    T.assertEqual('-Infinity', new Decimal(new D(-1 / 0)).valueOf());
    T.assertEqual('-0', new Decimal(new D('-0')).valueOf());
    T.assertEqual('0', new Decimal(new D(0)).valueOf());
    Object.freeze(D.prototype);
    Object.freeze(D.format);
    Object.freeze(D);
    one = new D(1);
    T.assert(one.constructor === D);
    T.assert(D.prototype.constructor === D);
    T.assertEqual('0.84147098480789650665', String(one.sin()));
    T.assertEqual('1,234.5', new D('1234.5').toFormat());
    D = D.clone({ precision: 5 });
    one = new D(1);
    T.assert(one.constructor === D);
    T.assertEqual('0.33333', String(one.div(3)));

    // Terminating a script does not run its `finally` blocks.
    D = Decimal.clone(settings);
    one = new D(1);
    manyDigits = new D('1.23456789012345678901234');
    ref = getState();
    for (i = 0; i < 3; i++) {
      try {
        require('vm').runInNewContext('for (;;) f()', {
          f: function () { new D('12345.678').sin(); D.atan2('1.2', '-3'); new D('2.5').pow('0.7'); }
        }, { timeout: 5 + i });
      } catch (e) {
        T.assertEqual('ERR_SCRIPT_EXECUTION_TIMEOUT', e.code);
      }
      T.assertEqual(ref, getState());
    }
  }
});
