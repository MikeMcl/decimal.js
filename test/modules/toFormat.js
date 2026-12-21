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
