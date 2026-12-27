if (typeof T === 'undefined') require('../../setup');

T('tan', function () {

  function t(n, pr, rm, expected) {
    Decimal.precision = pr;
    Decimal.rounding = rm;
    T.assertEqual(expected, new Decimal(n).tan().valueOf());
  }

  Decimal.config({
    precision: 40,
    rounding: 4,
    toExpNeg: -9e15,
    toExpPos: 9e15,
    minE: -9e15,
    maxE: 9e15
  });

  // pi/4 truncated, so just below pi/4, and rounded up, so just above it.
  Decimal.precision = 700;
  Decimal.rounding = 1;
  var below = Decimal.atan(1);
  Decimal.rounding = 0;
  var above = Decimal.atan(1);
  t(below, 20, 1, '0.99999999999999999999');
  t(below, 20, 2, '1');
  t(above, 20, 0, '1.0000000000000000001');
  t(above, 20, 3, '1');

  // The result must be correctly rounded or throw, with the configuration unchanged.
  Decimal.precision = 1015;
  Decimal.rounding = 1;
  var x = Decimal.atan(1);
  Decimal.config({ precision: 20, rounding: 1, minE: -50, maxE: 50 });
  T.assertException(function () { Decimal.tan(x); }, 'tan of pi/4 to 1015 digits with precision 20');
  T.assertEqual('20, 1, -50, 50',
    [Decimal.precision, Decimal.rounding, Decimal.minE, Decimal.maxE].join(', '));
});
