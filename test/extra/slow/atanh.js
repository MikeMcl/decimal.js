if (typeof T === 'undefined') require('../../setup');

T('atanh', function () {

  Decimal.config({
    precision: 40,
    rounding: 4,
    toExpNeg: -9e15,
    toExpPos: 9e15,
    minE: -9e15,
    maxE: 9e15
  });

  // There is no precision limit, and the configuration is unchanged.
  Decimal.precision = 2000;
  T.assertEqual('2.64665241236224619770506064593', Decimal.atanh(0.99).toSD(30, 1).valueOf());
  T.assertEqual(2000, Decimal.precision);
  T.assertEqual(4, Decimal.rounding);
});
