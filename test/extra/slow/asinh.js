if (typeof T === 'undefined') require('../../setup');

T('asinh', function () {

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
  T.assertEqual('5.29834236561058875736882568911', Decimal.asinh(100).toSD(30, 1).valueOf());
});
