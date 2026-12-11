if (typeof T === 'undefined') require('../setup');

T('sum', function () {
  var down, expected, i, many, negDown, negUp, t, tx, up;

  t = function () {
    T.assertEqualDecimal(expected, Decimal.sum.apply(Decimal, arguments));
  };

  tx = function (fn, msg) {
    T.assertException(fn, msg);
  };

  Decimal.config({
    precision: 20,
    rounding: 4,
    toExpNeg: -7,
    toExpPos: 21,
    minE: -9e15,
    maxE: 9e15
  });

  expected = new Decimal(0);

  t('0');
  t('0', new Decimal(0));
  t(1, 0, '-1');
  t(0, new Decimal('-10'), 0, 0, 0, 0, 0, 10);
  t(11, -11);
  t(1, '2', new Decimal(3), new Decimal('4'), -10);
  t(new Decimal(-10), '9', new Decimal(0.01), 0.99);

  expected = new Decimal(10);

  t('10');
  t('0', new Decimal('10'));
  t(10, 0);
  t(0, 0, 0, 0, 0, 0, 10);
  t(11, -1);
  t(1, '2', new Decimal(3), new Decimal('4'));
  t('9', new Decimal(0.01), 0.99);

  expected = new Decimal(600);

  t(100, 200, 300);
  t('100', '200', '300');
  t(new Decimal(100), new Decimal(200), new Decimal(300));
  t(100, '200', new Decimal(300));
  t(99.9, 200.05, 300.05);

  expected = new Decimal(NaN);

  t(NaN);
  t('1', NaN);
  t(100, 200, NaN);
  t(NaN, 0, '9', new Decimal(0), 11, Infinity);
  t(0, new Decimal('-Infinity'), '9', new Decimal(NaN), 11);
  t(4, '-Infinity', 0, '9', new Decimal(0), Infinity, 2);

  expected = new Decimal(Infinity);

  t(Infinity);
  t(1, '1e10000000000000000000000000000000000000000', '4');
  t(100, 200, 'Infinity');
  t(0, new Decimal('Infinity'), '9', new Decimal(0), 11);
  t(0, '9', new Decimal(0), 11, Infinity);
  t(4, new Decimal(Infinity), 0, '9', new Decimal(0), Infinity, 2);

  expected = new Decimal(-Infinity);

  t(-Infinity);
  t(1, '-1e10000000000000000000000000000000000000000', '4');
  t(100, 200, '-Infinity');
  t(0, new Decimal('-Infinity'), '9', new Decimal(0), 11);
  t(0, '9', new Decimal(0), 11, -Infinity);
  t(4, new Decimal(-Infinity), 0, '9', new Decimal(0), -Infinity, 2);

  t = function (expected, pr, rm, arr) {
    Decimal.set({ precision: pr, rounding: rm });
    T.assertEqualDecimal(new Decimal(expected), Decimal.sum.apply(Decimal, arr));
  };

  // No arguments: the sum of nothing is zero, as for `hypot`.
  t('0', 20, 4, []);
  T.assertEqual(1, Decimal.sum().s);

  // A single argument is rounded to precision.
  t('123460', 5, 4, ['123456.789']);
  t('-123460', 5, 4, ['-123456.789']);

  // Two arguments are added exactly and the result rounded once, however different the exponents.
  t('1e+30', 20, 4, ['1e30', '0.5']);
  t('1e+30', 20, 4, ['1e30', '-0.5']);
  t('0', 20, 4, ['1e30', '-1e30']);

  // Large arguments that cancel must not take the smaller ones with them (issue #283).
  t('0.5', 20, 4, ['1e30', '0.5', '-1e30']);
  t('0.5', 20, 4, ['1e30', '-1e30', '0.5']);
  t('0.5', 20, 4, ['0.5', '1e30', '-1e30']);
  t('0.5', 20, 4, ['0.5', '-1e30', '1e30']);
  t('0.5', 20, 4, ['-1e30', '1e30', '0.5']);
  t('0.5', 20, 4, ['-1e30', '0.5', '1e30']);

  t('-0.5', 20, 4, ['-1e30', '-0.5', '1e30']);
  t('-0.5', 20, 4, ['1e30', '-1e30', '-0.5']);
  t('0.5', 20, 4, [new Decimal('1e30'), new Decimal('0.5'), new Decimal('-1e30')]);

  t('2e-30', 20, 4, ['1e30', '-1e30', '2e-30']);
  t('2e-30', 20, 4, ['1e30', '-1e30', '1e-30', '1e-30']);

  // The second case from issue #283, at precision 5.
  t('12345', 5, 4, ['12344.5', '-1e-40', '1e-35']);
  t('12345', 5, 4, ['1e-35', '-1e-40', '12344.5']);
  t('12345', 5, 4, ['-1e-40', '12344.5', '1e-35']);

  // The sign of a perturbing term decides the direction of the rounding.
  t('12344', 5, 4, ['12344.5', '1e-40', '-1e-35']);
  t('12344', 5, 4, ['-1e-35', '1e-40', '12344.5']);

  // Only the result is rounded: 1.0499999999 rounds down at precision 2, although rounding 1.05
  // on its own would round up. Likewise 1.05 - 0.001 + 0.001 is exactly 1.05, not two roundings.
  t('1', 2, 4, ['1.05', '-1e-10']);
  t('1.1', 2, 4, ['1.05', '1e-10']);
  t('1.1', 2, 4, ['1.05', '-0.001', '0.001']);

  // Multi-word borrow chains and leading-word cancellation.
  t('1', 20, 4, ['1e14', '-99999999999999']);
  t('0.5', 20, 4, ['1e14', '-99999999999999.5']);
  t('0.8', 20, 4, ['1e14', '0.3', '-99999999999999.5']);
  t('1.2', 20, 4, ['1e14', '0.7', '-99999999999999.5']);
  t('1e-7', 20, 4, ['1e7', '-9999999.9999999']);
  t('1.00000009999999', 20, 4, ['1e7', '1e-7', '1e-14', '-9999999', '-2e-14']);

  // An exact tie, created by cancelling a tiny perturbation, rounds to even.
  t('12344', 5, 6, ['12344.5', '1e-40', '-1e-40']);
  t('12346', 5, 6, ['12345.5', '1e-40', '-1e-40']);

  // A digit far below the precision still decides the direction of the rounding.
  t('1e+1000000000', 5, 4, ['1e1000000000', '-1']);
  t('9.9999e+999999999', 5, 1, ['1e1000000000', '-1']);

  // Every rounding mode, with a tie created by cancelling a tiny perturbation.
  up      = ['12345', '12344', '12345', '12344', '12345', '12345', '12345', '12345', '12345'];
  down    = ['12345', '12344', '12345', '12344', '12344', '12344', '12344', '12344', '12344'];
  negUp   = ['-12345', '-12344', '-12344', '-12345', '-12345', '-12345', '-12345', '-12345',
    '-12345'];
  negDown = ['-12345', '-12344', '-12344', '-12345', '-12344', '-12344', '-12344', '-12344',
    '-12344'];

  for (i = 0; i < 9; i++) {
    t(up[i], 5, i, ['12344.5', '1e-40']);
    t(down[i], 5, i, ['12344.5', '-1e-40']);
    t(negUp[i], 5, i, ['-12344.5', '-1e-40']);
    t(negDown[i], 5, i, ['-12344.5', '1e-40']);
  }

  // Adding is exact while the arguments are no more than 10,000 decimal places apart.
  t('0.5', 20, 4, ['1e9900', '0.5', '-1e9900']);
  t('0.5', 20, 4, ['1e9999', '0.5', '-1e9999']);
  t('1', 20, 4, ['1e10000', '1', '-1e10000']);
  t('1e-5000', 20, 4, ['1e5000', '1e-5000', '-1e5000']);
  t('-0.5', 20, 4, ['-1e9999', '-0.5', '1e9999']);
  t('0.5', 20, 4, ['1e1000000000', '0.5', '-1e1000000000']);
  t('0.5', 20, 4, ['1e30', '1e30', '-2e30', '0.5']);

  // The spread that matters is of the digits, not just the exponents: the largest argument here
  // has 5,002 digits, and the lowest digit of all is 10,001 places below the highest.
  t('1e-5001', 20, 4, ['1.' + new Array(5001).join('0') + '1', '-1', '1e4999', '-1e4999']);

  // A carry out of the largest argument does not add to the distance either.
  t('0.5', 20, 4, ['9e9999', '9e9999', '0.5', '-9e9999', '-9e9999']);

  // Nor does the number of arguments, or the length of any one of them.
  many = ['1e10000'];
  for (i = 0; i < 20; i++) many.push('1');
  many.push('-1e10000');
  t('20', 20, 4, many);

  many = ['1e5000', '1e-5000', '1e2500', '-1e2500', '0.5', '-0.5', '1e-4999', '3.14159',
    '-3.14159', '-1e5000'];
  t('1.1e-4999', 20, 4, many);

  many = ['1e8000', '1e-1000', '1e-1001', '1e-1002', '1e-1003', '1e-1004', '1e-1005', '1e-1006',
    '1e-1007', '1e-1008', '1e-1009', '-1e8000'];
  t('1.111111111e-1000', 20, 4, many);

  many = [];
  for (i = 1; i <= 20; i++) many.push(String(i));
  t('210', 20, 4, many);

  // A thousand terms, all of which would be lost if the summation were rounded as it went.
  many = ['1e20'];
  for (i = 0; i < 1000; i++) many.push('1e-20');
  many.push('-1e20');
  t('1e-17', 20, 4, many);

  // Two passes are needed to make this sum exact at precision 2.
  t('1e-60', 2, 4, ['1e30', '1e-60', '-1e30', '1e56', '-1e56']);

  // The same arguments can be summed at different precisions.
  many = ['1e20', '5e-20', '-1e20', '1e-20', '2e20', '-2e20', '-3e-20', '0.5'];
  t('0.5', 1, 4, many);
  t('0.5', 5, 4, many);
  t('0.50000000000000000003', 20, 4, many);

  many = ['1e10', '1234.5678', '-1e10', '-1234.5', '1e-10', '0.1'];
  t('0.168', 3, 4, many);
  t('0.1678000001', 20, 4, many);

  // One long argument among one-digit ones.
  t('1.2345678901234567890123456789111111111001234567890123456789', 60, 4,
    ['1e100', '1.234567890123456789012345678901234567890123456789012345678901', '-1e100',
    '9.87654321e-30']);

  // A zero argument is outside the spread, so all 10,000 places here are between the others.
  t('1e+10000', 20, 4, ['1e20000', 0, '-1e20000', '1e10000']);

  // Arguments further apart than that are summed exactly too.
  t('0.5', 20, 4, ['1e20000', '0.5', '-1e20000']);
  t('1', 20, 4, ['1e20000', '0.5', '-1e20000', '0.5']);

  // Exponents at the limits of the range. An argument whose exponent is outside the range is
  // clamped by its conversion to a Decimal, as it would be by the constructor.
  t('1e-9000000000000000', 20, 4, ['1e9000000000000000', '-1e9000000000000000',
    '1e-9000000000000000']);
  t('1e-9000000000000000', 20, 4, ['1e-9000000000000000', '1e-9000000000000001']);
  t('1e-9000000000000000', 20, 4, ['1e30', '1e-9000000000000000', '-1e30']);
  t('9e+9000000000000000', 20, 4, ['9e9000000000000000', '9e9000000000000000',
    '-9e9000000000000000']);
  t('Infinity', 20, 4, ['9e9000000000000000', '9e9000000000000000']);

  // Rounding modes, with an exact sum of 1.05 at precision 2.
  t('1.1', 2, 0, ['1.05']);
  t('1', 2, 1, ['1.05']);
  t('1.1', 2, 2, ['1.05']);
  t('1', 2, 3, ['1.05']);
  t('1.1', 2, 4, ['1.05']);
  t('1', 2, 5, ['1.05']);
  t('1', 2, 6, ['1.05']);
  t('1.1', 2, 7, ['1.05']);
  t('1', 2, 8, ['1.05']);

  // An invalid argument throws, whatever its position and whatever precedes it.
  tx(function () { Decimal.sum('rubbish'); }, 'sum("rubbish")');
  tx(function () { Decimal.sum(NaN, 'rubbish'); }, 'sum(NaN, "rubbish")');
  tx(function () { Decimal.sum(NaN, '1', 'rubbish'); }, 'sum(NaN, "1", "rubbish")');
  tx(function () { Decimal.sum('1', NaN, 'rubbish'); }, 'sum("1", NaN, "rubbish")');
  tx(function () { Decimal.sum('1', 'rubbish', NaN); }, 'sum("1", "rubbish", NaN)');
  tx(function () { Decimal.sum('Infinity', '-Infinity', 'rubbish'); },
    'sum("Infinity", "-Infinity", "rubbish")');
  tx(function () { Decimal.sum(['1', 'rubbish']); }, 'sum(["1", "rubbish"])');

  // The arguments can also be given as a single array.
  t('0', 20, 4, [[]]);
  t('0.5', 20, 4, [['1e30', '0.5', '-1e30']]);
  t('12345', 5, 4, [['12344.5', '-1e-40', '1e-35']]);
  t('1e+10000', 20, 4, [['1e20000', 0, '-1e20000', '1e10000']]);

  // Only an array is expanded: array-likes, such as typed arrays and arguments objects, are values.
  tx(function () { Decimal.sum(new Float64Array([1, 2])); }, 'sum(Float64Array)');
  tx(function () { Decimal.sum((function () { return arguments; })('1', '2')); },
    'sum(arguments object)');
  tx(function () { Decimal.sum({ length: 2, 0: '1', 1: '2' }); }, 'sum(array-like object)');

  // A string is a value, not an array of digits.
  t('123', 20, 4, ['123']);

  t = function (expected, actual) {
    T.assertEqual(expected, actual);
  };

  Decimal.set({ rounding: 4 });  // ROUND_HALF_UP

  // Signed zeros.
  t(-1, Decimal.sum(-0).s);
  t(1, Decimal.sum(0, 0).s);
  t(1, Decimal.sum(0, -0).s);
  t(1, Decimal.sum(-0, 0).s);
  t(-1, Decimal.sum(-0, -0).s);
  t(1, Decimal.sum('1e30', '-1e30').s);

  Decimal.set({ rounding: 3 });  // ROUND_FLOOR

  t(1, Decimal.sum(0, 0).s);
  t(-1, Decimal.sum(0, -0).s);
  // Exact cancellation is negative zero when rounding towards -Infinity.
  t(-1, Decimal.sum('1e30', '-1e30').s);
  t(-1, Decimal.sum('5', '-5').s);

  Decimal.set({ precision: 20, rounding: 4 });
});
