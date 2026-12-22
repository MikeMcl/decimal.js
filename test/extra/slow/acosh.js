if (typeof T === 'undefined') require('../../setup');

T('acosh', function () {

  Decimal.config({
    precision: 40,
    rounding: 4,
    toExpNeg: -9e15,
    toExpPos: 9e15,
    minE: -9e15,
    maxE: 9e15
  });

  // There is no precision limit.
  Decimal.precision = 2000;
  Decimal.rounding = 4;
  T.assertEqual('1.76274717403908605046521864995', Decimal.acosh(3).toSD(30, 1).valueOf());
});
