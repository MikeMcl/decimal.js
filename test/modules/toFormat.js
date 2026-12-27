if (typeof T === 'undefined') require('../setup');

T('toFormat', function () {

  var defaultFormat = {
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
  };

  function t(expected, value) {
    var args = Array.prototype.slice.call(arguments, 2),
      x = new Decimal(value);

    T.assertEqual(expected, x.toFormat.apply(x, args));
  }

  function restoreDefaultFormat() {
    Decimal.config({ format: defaultFormat });
  }

  var tx = T.assertException;

  Decimal.config({
    precision: 20,
    rounding: 4,
    toExpNeg: -7,
    toExpPos: 21,
    minE: -9e15,
    maxE: 9e15,
    format: defaultFormat
  });

  // No arguments: default formatting, no rounding.

  t('0', 0);
  t('1', 1);
  t('-1', -1);
  t('123.456', 123.456);
  t('NaN', NaN);
  t('Infinity', 1 / 0);
  t('-Infinity', -1 / 0);

  t('9,876.54321', 9876.54321);
  t('4,018,736,400,000,000,000,000', '4.0187364e+21');

  t('999,999,999,999,999', 999999999999999);
  t('99,999,999,999,999', 99999999999999);
  t('9,999,999,999,999', 9999999999999);
  t('999,999,999,999', 999999999999);
  t('99,999,999,999', 99999999999);
  t('9,999,999,999', 9999999999);
  t('999,999,999', 999999999);
  t('99,999,999', 99999999);
  t('9,999,999', 9999999);
  t('999,999', 999999);
  t('99,999', 99999);
  t('9,999', 9999);
  t('999', 999);
  t('99', 99);
  t('9', 9);

  t('76,852.342091', '7.6852342091e+4');

  // Scalar dp = exact decimal places.

  t('0', 0, 0);
  t('0.0', 0, 1);
  t('0.00', '-0', 2);
  t('1.00', 1, 2);
  t('-1.000', -1, 3);
  t('123.4560', 123.456, 4);
  t('NaN', NaN, 5);
  t('Infinity', 1 / 0, 6);
  t('-Infinity', -1 / 0, 7);

  t('9,876.54', 9876.54321, 2);
  t('76,852.34', '7.6852342091e+4', 2);

  // rm with scalar dp.

  t('1.56', '1.555', 2, 0);
  t('1.55', '1.555', 2, 1);
  t('1.56', '1.555', 2, 4);
  t('1.55', '1.555', 2, 5);
  t('-0.00', '-0.00001', 2);

  // groupSeparator override.

  Decimal.config({ format: { groupSeparator: ' ' }});

  t('76 852.34', '7.6852342091e+4', 2);
  t('76 852.342091', '7.6852342091e+4');
  t('76 852.3420910871', '7.6852342091087145832640897e+4', 10);

  restoreDefaultFormat();

  // fractionGroupSize.

  Decimal.config({ format: {
    groupSeparator: ' ',
    fractionGroupSeparator: ' ',
    fractionGroupSize: 5
  }});

  t('4 018 736 400 000 000 000 000', '4.0187364e+21');
  t('76 852.34209 10871 45832 64089', '7.685234209108714583264089e+4', 20);
  t('76 852.34209 10871 45832 64089 7', '7.6852342091087145832640897e+4', 21);
  t('76 852.34209 10871 45832 64089 70000', '7.6852342091087145832640897e+4', 25);

  t('999 999 999 999 999', 999999999999999, 0);
  t('99 999 999 999 999.0', 99999999999999, 1);
  t('9 999 999 999 999.00', 9999999999999, 2);
  t('999 999 999 999.000', 999999999999, 3);
  t('99 999 999 999.0000', 99999999999, 4);
  t('9 999 999 999.00000', 9999999999, 5);
  t('999 999 999.00000 0', 999999999, 6);
  t('99 999 999.00000 00', 99999999, 7);
  t('9 999 999.00000 000', 9999999, 8);
  t('999 999.00000 0000', 999999, 9);
  t('99 999.00000 00000', 99999, 10);
  t('9 999.00000 00000 0', 9999, 11);
  t('999.00000 00000 00', 999, 12);
  t('99.00000 00000 000', 99, 13);
  t('9.00000 00000 0000', 9, 14);

  restoreDefaultFormat();

  // fractionGroupSize = 0.

  Decimal.config({ format: {
    groupSeparator: ' ',
    fractionGroupSize: 0
  }});

  t('76 852.34209108714583264089', '7.685234209108714583264089e+4', 20);
  t('76 852.342091087145832640897', '7.6852342091087145832640897e+4', 21);

  restoreDefaultFormat();

  // secondaryGroupSize (Indian-style grouping).

  Decimal.config({ format: { secondaryGroupSize: 2 }});

  t('9,876.54321', 9876.54321);
  t('10,00,037.123', '1000037.123456789', 3);
  t('4,01,87,36,40,00,00,00,00,00,000', '4.0187364e+21');

  t('99,99,99,99,99,99,999', 999999999999999);
  t('9,99,99,99,99,99,999', 99999999999999);
  t('99,99,99,99,99,999', 9999999999999);
  t('9,99,99,99,99,999', 999999999999);

  restoreDefaultFormat();

  // dp [min, null]: minimum decimal places.

  t('100.00', 100, [2, null]);
  t('12.30', 12.3, [2, null]);
  t('12.345', 12.345, [2, null]);
  t('1,234.00', 1234, [2, null]);
  t('1,234.56789', 1234.56789, [2, null]);
  t('NaN', NaN, [2, null]);
  t('Infinity', 1 / 0, [2, null]);
  t('-Infinity', -1 / 0, [2, null]);

  // dp [null, max]: maximum decimal places.

  t('100', 100, [null, 5]);
  t('12.3', 12.3, [null, 5]);
  t('12.34568', 12.3456789, [null, 5]);
  t('12.346', 12.3456789, [null, 3]);
  t('12', 12.3456789, [null, 0]);
  t('0', 0, [null, 5]);
  t('NaN', NaN, [null, 5]);
  t('Infinity', 1 / 0, [null, 5]);
  t('-Infinity', -1 / 0, [null, 5]);

  // dp [min, max]: clamped range.

  t('100.00', 100, [2, 5]);
  t('12.30', 12.3, [2, 5]);
  t('12.345', 12.345, [2, 5]);
  t('12.34568', 12.3456789, [2, 5]);
  t('0.00', 0, [2, 5]);
  t('NaN', NaN, [2, 5]);
  t('Infinity', 1 / 0, [2, 5]);

  // [min, max] where min == max is equivalent to scalar dp.
  t('12.35', 12.345, [2, 2]);
  t('12.00', 12, [2, 2]);

  // rm with [min, max] (rounding applies when clamping to max).
  t('1.56', '1.555', [null, 2], 0);
  t('1.55', '1.555', [null, 2], 1);
  t('1.56', '1.555', [null, 2], 4);
  t('1.55', '1.555', [null, 2], 5);

  // Zeros that are left by rounding to max are removed, down to min.
  t('1', '1.0004', [null, 3]);
  t('1', '1.0004', [0, 3]);
  t('1.0', '1.0004', [1, 3]);
  t('1.000', '1.0004', [3, 3]);
  t('1.000', '1.0004', 3);
  t('12.30', '12.3001', [2, 3]);
  t('12.3', '12.3001', [null, 3]);
  t('12.301', '12.3001', [null, 3], 0);
  t('12.3', '12.3001', [null, 3], 1);
  t('12.305', '12.30501', [1, 4]);
  t('12.3000001', '12.30000009', [1, 7]);
  t('1.00', '0.99996', [2, 4]);
  t('1', '0.99996', [null, 4]);
  t('0.9999', '0.99996', [2, 4], 1);
  t('-1,000', '-999.99996', [-1, 4]);
  t('1,000', '999.99996', [null, 4]);
  t('100', '100.04', [null, 1]);
  t('100', '100.4', [null, 0]);
  t('100', '104', [null, -1]);
  t('100', '100', [null, 5]);
  t('0', '0.00001', [null, 3]);
  t('0.0', '0.00001', [1, 3]);
  t('-0', '-0.00001', [null, 3]);
  t('-0.00', '-0.00001', [2, 3]);
  t('0.001', '0.00001', [null, 3], 0);
  t('1.23 4', '1.2340001', [null, 6], { fractionGroupSeparator: ' ', fractionGroupSize: 2 });
  t('1.23', '1.2300001', [null, 6], { fractionGroupSeparator: ' ', fractionGroupSize: 2 });
  t('1.23 00', '1.2300001', [4, 6], { fractionGroupSeparator: ' ', fractionGroupSize: 2 });
  t('$1 USD', '1.0004', [null, 3], { prefix: '$', suffix: ' USD', decimalSeparator: ',' });

  // Negative decimal places: round to a multiple of 10^-dp.

  t('1,235,000', '1234567.891', -3);
  t('1,234,000', '1234567.891', -3, 1);
  t('1,300', 1250, -2);
  t('1,200', 1250, -2, 6);
  t('-1,300', -1250, -2);
  t('0', 4, -1);
  t('-0', -4, -1);
  t('0', 0, -3, 0);
  t('NaN', NaN, -1);
  t('-Infinity', -1 / 0, -2);
  t('$1,200', 1234, -2, { prefix: '$' });
  t('(1,200)', -1234, -2, 1, { negativeSign: '(', suffix: ')' });

  // A negative min has no effect, as the value always has at least zero decimal places.
  t('1,234.5', 1234.5, [-2, 3]);
  t('1,200', 1234.5, [null, -2]);
  t('1,200', 1234.5, [-5, -2]);
  t('1,234.5', 1234.5, [-2, null]);
  t('NaN', NaN, [-2, 3]);
  t('Infinity', 1 / 0, [-2, -1]);

  // Negative decimal places: each rounding mode, for values half way between multiples of 10.
  [
    ['30', '40', '-30', '-40', '10', '-10'],
    ['20', '30', '-20', '-30', '0', '-0'],
    ['30', '40', '-20', '-30', '10', '-0'],
    ['20', '30', '-30', '-40', '0', '-10'],
    ['30', '40', '-30', '-40', '10', '-10'],
    ['20', '30', '-20', '-30', '0', '-0'],
    ['20', '40', '-20', '-40', '0', '-0'],
    ['30', '40', '-20', '-30', '10', '-0'],
    ['20', '30', '-30', '-40', '0', '-10']
  ].forEach(function (expected, rm) {
    [25, 35, -25, -35, 5, -5].forEach(function (value, i) {
      t(expected[i], value, -1, rm);
      t(expected[i], value, [null, -1], rm);
      t(expected[i], value, [-1, -1], rm);
    });
  });

  // Just above or below half way.
  t('30', '25.00000000000000000001', -1, 5);
  t('20', '24.99999999999999999999', -1, 4);
  t('-30', '-25.00000000000000000001', -1, 7);
  t('-20', '-24.99999999999999999999', -1, 8);

  // The value is smaller than the multiple.
  t('1,000', '0.001', -3, 0);
  t('0', '0.001', -3, 1);
  t('-0', '-0.001', -3, 2);
  t('-1,000', '-0.001', -3, 3);
  t('0', 499, -3);
  t('1,000', 500, -3);
  t('0', 500, -3, 6);
  t('0', 50, -3);
  t('0', 999, -4);
  t('100,000,000,000,000,000,000', '1e-30', -20, 2);
  t('0', 5, -1e9);

  // Rounding up gives another digit, and maybe another group. The digits are stored in groups of 7.
  t('1,000', 950, -2);
  t('10,000', 9999, -1);
  t('1,000,000', 999950, -2);
  t('1,00,000', 99950, -2, { secondaryGroupSize: 2 });
  t('10,000,000', 9999999, -7, 0);
  t('10,000,000', 9999999, -1);
  t('10,000,000', 1, -7, 0);
  t('100,000,000,000,000', '50000000000000', -14);
  t('100,000,000,000,000', '99999999999999.9', -14);
  t('12,345,678,900,000,000,000', '12345678901234567890', -10);

  // The value is already a multiple.
  t('1,200', 1200, -2, 0);
  t('1,000,000,000,000,000,000,000', '1e21', -21, 0);
  t('1,000,000,000,000,000,000,000', '1e21', -3, 0);

  // Zero.
  t('0', 0, -2);
  t('0', '-0', -2);
  t('0', '-0', -2, 3);
  t('0', 0, [null, -2], 2);

  // An array, where only a negative maximum has an effect.
  t('1,200', 1234.5, [undefined, -2]);
  t('1,200', 1234.5, [-2, -2]);
  t('1,235', 1234.5, [-2, 0]);
  t('1,234.5', 1234.5, [-2]);
  t('1,234', 1234, [-2, 5]);
  t('1,200', 1250, [null, -2], 6);
  t('1,300', 1250, [null, -2], null);

  // Formatted.
  t('123 5000', '1234567.891', -3, { groupSeparator: ' ', groupSize: 4 });
  t('1235000', '1234567.891', -3, { groupSize: 0 });
  t('1,235,000', '1234567.891', -3, { decimalSeparator: '!', fractionGroupSeparator: '!', fractionGroupSize: 1 });
  t('+1,000 m', 1234, -3, { positiveSign: '+', suffix: ' m' });
  t('+0', 4, -1, { positiveSign: '+' });
  t('$(0)', -4, -1, null, { prefix: '$', negativeSign: '(', suffix: ')' });

  // The settings that do, and do not, have an effect.
  Decimal.config({ rounding: 3, precision: 1, maxE: 2 });
  t('-100', '-99', -2);
  t('900', 999, [null, -2]);
  t('1,000', 999.5, -3, 0);
  Decimal.config({ rounding: 4, precision: 20, maxE: 9e15 });

  // negativeSign and positiveSign.

  t('(1,234.56)', -1234.56, { negativeSign: '(', suffix: ')' });
  t('1,234.56', 1234.56, { negativeSign: '(' });
  t('\u22121,234', -1234, { negativeSign: '\u2212' });
  t('+1,234', 1234, { positiveSign: '+' });
  t('-1,234', -1234, { positiveSign: '+' });
  t('+0', 0, { positiveSign: '+' });

  // prefix and suffix.

  t('$1,234.56', 1234.56, { prefix: '$' });
  t('$-1,234.56', -1234.56, { prefix: '$' });
  t('1,234.56€', 1234.56, { suffix: '€' });
  t('-1,234.56€', -1234.56, { suffix: '€' });
  t('$1,234.56 USD', 1234.56, { prefix: '$', suffix: ' USD' });

  // prefix with negativeSign: embed symbol in sign for sign-after-prefix behaviour.
  t('(1,234.56)', -1234.56, { negativeSign: '(', suffix: ')' });
  t('\u00a3-1,234.56', -1234.56, { prefix: '\u00a3' });

  // prefix with positiveSign.
  t('$+1,234.56', 1234.56, { positiveSign: '+', prefix: '$' });
  t('$-1,234.56', -1234.56, { positiveSign: '+', prefix: '$' });

  // NaN is affected by prefix and suffix.
  // Infinity is affected by prefix/suffix/negativeSign/positiveSign.

  t('$NaN', NaN, { prefix: '$' });
  t('$Infinity', 1 / 0, { prefix: '$' });
  t('$-Infinity', -1 / 0, { prefix: '$' });
  t('NaN USD', NaN, { suffix: ' USD' });
  t('NaN', NaN, { negativeSign: '(' });
  t('NaN', NaN, { positiveSign: '+' });
  t('+Infinity', 1 / 0, { positiveSign: '+' });

  // prefix and suffix with dp.

  t('Amount: 1,234.50 USD', 1234.5, [2, null], null, {
    prefix: 'Amount: ',
    suffix: ' USD'
  });

  // Full options: European-style (sign embedded in negativeSign for -EUR behaviour).

  t('-€1.234.567,89', -1234567.89, 2, null, {
    negativeSign: '-\u20ac',
    decimalSeparator: ',',
    groupSeparator: '.',
    groupSize: 3
  });

  restoreDefaultFormat();

  // Per-call dp with format defaults.

  t('100.00', 100, [2, 5]);
  t('12.30', 12.3, [2, 5]);
  t('12.34568', 12.3456789, [2, 5]);
  t('12.346', 12.3456789, [null, 3]);
  t('12.3456789', 12.3456789, [0, 10]);
  t('100.000', 100, 3);
  t('12.346', 12.3456789, 3);

  // Null and undefined keep current formatting defaults and do not round.

  t('123,456,789.123456789', '123456789.123456789');
  t('123,456,789.123456789', '123456789.123456789', null);
  t('123,456,789.123456789', '123456789.123456789', undefined);

  // Options that are omitted or undefined have the values of the format property of the constructor.

  Decimal.config({ format: { groupSeparator: ' ', groupSize: 4, positiveSign: '+', suffix: ' m' }});

  t('+12 3456.5 m', 123456.5);
  t('+12 3456.5 cm', 123456.5, { suffix: ' cm' });
  t('+12_3456.50 m', 123456.5, 2, { groupSeparator: '_' });
  t('+12 3456.5 m', 123456.5, { groupSeparator: undefined, groupSize: undefined, suffix: undefined });
  t('+12 3000 m', 123456.5, -3, 1, { suffix: undefined });

  restoreDefaultFormat();

  // fractionGroupSize: 0

  t('1.23456789', '1.23456789', { fractionGroupSeparator: ' ' });
  t('1.23456789', '1.23456789', { fractionGroupSeparator: ' ', fractionGroupSize: 0 });
  t('1.234 567 89', '1.23456789', { fractionGroupSeparator: ' ', fractionGroupSize: 3 });

  // groupSize: 0

  Decimal.config({ format: { groupSize: 0 }});

  t('100000.12', '100000.12');
  t('1234.56', '1234.56');
  t('-9.91', '-9.91');

  restoreDefaultFormat();

  // Error cases.

  tx(function () { new Decimal('1').toFormat('bad'); }, "toFormat('bad')");
  tx(function () { new Decimal('1').toFormat(true); }, 'toFormat(true)');
  tx(function () { new Decimal('1').toFormat([3, 1]); }, 'toFormat([3, 1])');
  tx(function () { new Decimal('1').toFormat(2, 9); }, 'toFormat(2, 9)');
  tx(function () { new Decimal('1').toFormat(2, null, 'bad'); }, "toFormat(2, null, 'bad')");

  // dp: not an integer, or out of range, including in an array.

  tx(function () { new Decimal('1').toFormat(-1e9 - 1); }, 'toFormat(-1e9 - 1)');
  tx(function () { new Decimal('1').toFormat(1.5); }, 'toFormat(1.5)');
  tx(function () { new Decimal('1').toFormat(1e9 + 1); }, 'toFormat(1e9 + 1)');
  tx(function () { new Decimal('1').toFormat([-1e9 - 1]); }, 'toFormat([-1e9 - 1])');
  tx(function () { new Decimal('1').toFormat([null, -1e9 - 1]); }, 'toFormat([null, -1e9 - 1])');
  tx(function () { new Decimal('1').toFormat([-1, -2]); }, 'toFormat([-1, -2])');
  tx(function () { new Decimal('1').toFormat([0, 1.5]); }, 'toFormat([0, 1.5])');
  tx(function () { new Decimal('1').toFormat(['0']); }, "toFormat(['0'])");
  tx(function () { new Decimal('1').toFormat([0, 1, 2]); }, 'toFormat([0, 1, 2])');

  // Invalid arguments throw whatever the value.

  tx(function () { new Decimal(NaN).toFormat(-1e9 - 1); }, 'NaN toFormat(-1e9 - 1)');
  tx(function () { new Decimal(1 / 0).toFormat([3, 1]); }, 'Infinity toFormat([3, 1])');
  tx(function () { new Decimal(NaN).toFormat(2, 9); }, 'NaN toFormat(2, 9)');
  tx(function () { new Decimal('1').toFormat(null, 9); }, 'toFormat(null, 9)');
  tx(function () { new Decimal('1').toFormat({}, 4); }, 'toFormat({}, 4)');
  tx(function () { new Decimal('1').toFormat(2, []); }, 'toFormat(2, [])');
  tx(function () { new Decimal('1').toFormat(2, 4, 0); }, 'toFormat(2, 4, 0)');
  tx(function () { new Decimal('1').toFormat({ groupSize: '3' }); }, "groupSize: '3'");
  tx(function () { new Decimal('1').toFormat({ groupSize: -1 }); }, 'groupSize: -1');
  tx(function () { new Decimal('1').toFormat({ groupSize: 1.5 }); }, 'groupSize: 1.5');
  tx(function () { new Decimal('1').toFormat({ groupSize: NaN }); }, 'groupSize: NaN');
  tx(function () { new Decimal('1').toFormat({ prefix: null }); }, 'prefix: null');
  tx(function () { new Decimal('1').toFormat({ decimalSeparator: 0 }); }, 'decimalSeparator: 0');

  // A Decimal is not a valid argument, as with toFixed.

  tx(function () { new Decimal('1').toFormat(new Decimal(2)); }, 'toFormat(new Decimal(2))');
  tx(function () { new Decimal('1').toFormat(new Decimal(-2)); }, 'toFormat(new Decimal(-2))');
  tx(function () { new Decimal('1').toFormat(new Decimal(NaN)); }, 'toFormat(new Decimal(NaN))');
  tx(function () { new Decimal('1').toFormat(new (Decimal.clone())(2)); }, 'toFormat(new (Decimal.clone())(2))');
  tx(function () { new Decimal('1').toFormat(new Decimal(2), 4); }, 'toFormat(new Decimal(2), 4)');
  tx(function () { new Decimal('1').toFormat(new Decimal(2), {}); }, 'toFormat(new Decimal(2), {})');
  tx(function () { new Decimal('1').toFormat([new Decimal(2)]); }, 'toFormat([new Decimal(2)])');
  tx(function () { new Decimal('1').toFormat([null, new Decimal(2)]); }, 'toFormat([null, new Decimal(2)])');
  tx(function () { new Decimal('1').toFormat(2, new Decimal(4)); }, 'toFormat(2, new Decimal(4))');
  tx(function () { new Decimal('1').toFormat(2, 4, new Decimal(2)); }, 'toFormat(2, 4, new Decimal(2))');
  tx(function () { new Decimal(NaN).toFormat(new Decimal(2)); }, 'NaN toFormat(new Decimal(2))');
  tx(function () { Decimal.config({ format: new Decimal(2) }); }, 'config({ format: new Decimal(2) })');

  // Nor is an array valid as options, or a typed array as any argument.

  tx(function () { new Decimal('1').toFormat(2, [1]); }, 'toFormat(2, [1])');
  tx(function () { new Decimal('1').toFormat(2, 4, [1]); }, 'toFormat(2, 4, [1])');
  tx(function () { Decimal.config({ format: [1] }); }, 'config({ format: [1] })');

  if (typeof Int8Array == 'function') {
    tx(function () { new Decimal('1').toFormat(new Int8Array([2, 5])); }, 'toFormat(Int8Array)');
    tx(function () { new Decimal('1').toFormat(new Int8Array([2])); }, 'toFormat(Int8Array)');
    tx(function () { new Decimal('1').toFormat([new Int8Array([2])]); }, 'toFormat([Int8Array])');
    tx(function () { new Decimal('1').toFormat(new Int8Array([2]), 4); }, 'toFormat(Int8Array, 4)');
    tx(function () { new Decimal('1').toFormat(2, new Int8Array([4])); }, 'toFormat(2, Int8Array)');
    tx(function () { new Decimal('1').toFormat(2, 4, new Int8Array(1)); }, 'toFormat(2, 4, Int8Array)');
    tx(function () { Decimal.config({ format: new Int8Array(1) }); }, 'config({ format: Int8Array })');
  }

  // Every position of options.

  t('1_234.5', '1234.5', { groupSeparator: '_' });
  t('1_234.50', '1234.5', 2, { groupSeparator: '_' });
  t('1_234.50', '1234.5', 2, undefined, { groupSeparator: '_' });
  t('1_234.50', '1234.5', 2, null, { groupSeparator: '_' });
  t('1_235', '1234.5', 0, 0, { groupSeparator: '_' });
  t('1_234.5', '1234.5', undefined, undefined, { groupSeparator: '_' });
  t('1_234.50', '1234.5', [2], { groupSeparator: '_' });
  t('1,234.5', '1234.5', []);
  t('1,234.5', '1234.5', {});
  t('1,234.5', '1234.5', { groupSeparator: undefined, unknown: 1 });

  // The minus sign is kept if a negative value is rounded to zero, as with toFixed.

  t('0', '-0');
  t('-0', '-0.1', 0);
  t('(0)', '-0.1', 0, { negativeSign: '(', suffix: ')' });

  // Separators are used literally.

  t('1$&234.56$17', '1234.567', { groupSeparator: '$&', fractionGroupSeparator: '$1', fractionGroupSize: 2 });

  // groupSize: 0 means no integer grouping, even with a secondaryGroupSize.

  t('1234567', 1234567, { groupSize: 0, secondaryGroupSize: 2 });
  t('1,2,3,4', 1234, { groupSize: 1 });

  // The result is not rounded to precision, or limited by maxE.

  Decimal.config({ precision: 3 });
  t('1,234,567.891', '1234567.891');
  t('1,234,567.9', '1234567.891', 1);
  Decimal.config({ precision: 20, maxE: 1 });
  t('100', '99.5', 0);
  Decimal.config({ maxE: 9e15 });

  // rounding is used if rm is omitted.

  Decimal.config({ rounding: 6 });
  t('1,234', '1234.5', 0);
  t('1,235', '1234.5', 0, 4);
  Decimal.config({ rounding: 4 });

  // format set by assignment: any missing properties have their default values.

  Decimal.format = { groupSeparator: ' ' };
  t('1 234.50', '1234.5', 2);
  Decimal.format = null;
  tx(function () { new Decimal('1').toFormat(); }, 'Decimal.format = null');
  Decimal.format = undefined;
  restoreDefaultFormat();

  Decimal.format.groupSeparator = '_';
  t('1_234', 1234);
  restoreDefaultFormat();
  t('1,234', 1234);

  // The arguments and settings are not changed.

  var options = { groupSeparator: ' ' },
    range = [2, 5];
  t('1 234.00', 1234, range, options);
  T.assertEqual(1, Object.keys(options).length);
  T.assertEqual('2,5', range.join());
  T.assertEqual(',', Decimal.format.groupSeparator);
});
