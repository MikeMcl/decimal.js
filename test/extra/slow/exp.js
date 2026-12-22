if (typeof T === 'undefined') require('../../setup');

T('exp', function () {

  function t(n, expected, pr, rm) {
    Decimal.precision = pr;
    Decimal.rounding = rm;
    T.assertEqual(expected, new Decimal(n).exp().valueOf());
  }

  Decimal.config({
    precision: 40,
    rounding: 4,
    toExpNeg: -9e15,
    toExpPos: 9e15,
    minE: -9e15,
    maxE: 9e15
  });

  // Inputs on both sides of rounding boundaries, needing more than 30 guard digits.
  // Expected values were checked with Python Decimal at 200 and 300 significant digits.
  var i, rm, boundaries = [
    ['0.4054651081081643819780131154643491365719904234624941976140143241441006712489142512677524278173134012', '1', 1],
    ['0.4054651081081643819780131154643491365719904234624941976140143241441006712489142512677524278173134013', '2', 1],
    ['-0.005012541823544282043093738958367781386597831048328707280874823484439635943483775951873462877397236752', '0.99', 2],
    ['-0.005012541823544282043093738958367781386597831048328707280874823484439635943483775951873462877397236751', '1', 2]
  ];

  for (i = 0; i < boundaries.length; i++) {
    for (rm = 4; rm <= 8; rm++) t(boundaries[i][0], boundaries[i][1], boundaries[i][2], rm);
  }
});
