if (typeof T === 'undefined') require('../setup');

T('toBigInt', function () {
  var i, x, y;

  // `toBigInt` is only defined if the environment supports BigInt.
  if (typeof BigInt != 'function') {
    T.assertEqual(undefined, Decimal.prototype.toBigInt);
    return;
  }

  // The expected value is a string as BigInt literals are a syntax error in older environments.
  function t(expected, n) {
    T.assertEqual(BigInt(expected), new Decimal(n).toBigInt());
  }

  function tNull(n) {
    T.assertEqual(null, new Decimal(n).toBigInt());
  }

  Decimal.config({
    precision: 20,
    rounding: 4,
    toExpNeg: -7,
    toExpPos: 21,
    minE: -9e15,
    maxE: 9e15
  });

  tNull(NaN);
  tNull(Infinity);
  tNull(-Infinity);
  tNull('9.999999e+9000000000000001');

  t('0', 0);
  t('0', -0);
  t('0', '0.000');
  t('0', '-0.000');
  t('1', 1);
  t('-1', -1);
  t('123', 123);
  t('-123', '-123.000');
  t('9999999', 9999999);
  t('10000000', 1e7);
  t('-10000000', -1e7);
  t('100000000000001', '100000000000001');
  t('9007199254740991', 9007199254740991);
  t('9007199254740993', '9007199254740993');
  t('-9007199254740993', '-9007199254740993');
  t('255', '0xff');

  // Exponential notation.
  t('1000000000000000000000', '1e21');
  t('-12300000000000000000000', '-1.23e22');
  t('1' + new Array(501).join('0'), '1e500');

  // The result is not rounded to `precision`.
  t('123456789012345678901234567890123456789', '123456789012345678901234567890123456789');
  t('123456789012345678901234567890123456789', '123456789012345678901234567890123456788.5');
  t('-123456789012345678901234567890123456788', '-123456789012345678901234567890123456788.4');

  // Round trip.
  y = BigInt('-98765432109876543210987654321098765432100000000000');
  T.assertEqual(y, new Decimal(y).toBigInt());

  // Rounding.
  t('0', 0.4);
  t('0', '0.49999999999999999999999999');
  t('1', 0.5);
  t('0', -0.4);
  t('-1', -0.5);
  t('0', 0.05);
  t('0', '5e-8');
  t('0', '1e-9000000000000000');
  t('10', 9.5);
  t('100', 99.9);
  t('10000000', '9999999.5');
  t('-10000000', '-9999999.5');
  t('100000000000000', '99999999999999.5');

  // The values are the results for 1.5, 2.5, -1.5, -2.5, 0.1 and -0.1 using rounding modes 0 to 8.
  y = [
    ['2', '3', '-2', '-3', '1', '-1'],
    ['1', '2', '-1', '-2', '0', '0'],
    ['2', '3', '-1', '-2', '1', '0'],
    ['1', '2', '-2', '-3', '0', '-1'],
    ['2', '3', '-2', '-3', '0', '0'],
    ['1', '2', '-1', '-2', '0', '0'],
    ['2', '2', '-2', '-2', '0', '0'],
    ['2', '3', '-1', '-2', '0', '0'],
    ['1', '2', '-2', '-3', '0', '0']
  ];

  for (i = 0; i < 9; i++) {
    Decimal.rounding = i;
    t(y[i][0], 1.5);
    t(y[i][1], 2.5);
    t(y[i][2], -1.5);
    t(y[i][3], -2.5);
    t(y[i][4], 0.1);
    t(y[i][5], -0.1);
  }

  Decimal.rounding = 0;
  t('1', '1e-9000000000000000');
  t('-1', '-1e-9000000000000000');

  // The rounded value can be beyond `maxE`.
  Decimal.config({ rounding: 4, maxE: 3 });
  t('10000', '9999.5');
  t('-10000', '-9999.5');
  tNull('10000');

  // A value created before `maxE` was lowered is converted exactly.
  Decimal.maxE = 9e15;
  x = new Decimal('1e50');
  Decimal.maxE = 10;
  T.assertEqual(BigInt('1' + new Array(51).join('0')), x.toBigInt());
  Decimal.maxE = 9e15;

  // The original value is unchanged, and later results are still rounded to `precision`.
  Decimal.precision = 5;
  x = new Decimal('-99999999.987654321');
  T.assertEqual(BigInt('-100000000'), x.toBigInt());
  T.assertEqual('-99999999.987654321', x.toString());
  T.assertEqual('2.2346', new Decimal('1.23456789').plus(1).toString());
});
