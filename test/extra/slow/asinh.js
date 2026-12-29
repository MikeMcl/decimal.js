if (typeof T === 'undefined') require('../../setup');

// Results of asinh, acosh and atanh that are found from the logarithm of a value just above 1, so that
// many more digits are needed for it. A small argument is only treated like that at a high precision.
// The last 40 digits of each result are compared with those calculated using mpmath.

T('asinh, acosh and atanh', function () {

  function t(fn, n, pr, expected) {
    Decimal.precision = pr;
    T.assertEqual(expected, new Decimal(n)[fn]().valueOf().slice(-40));
  }

  Decimal.config({
    precision: 40,
    rounding: 1,
    toExpNeg: -9e15,
    toExpPos: 9e15,
    minE: -9e15,
    maxE: 9e15
  });

  t('asinh', '3.141592653589793238462643383279502884197169399375105820974944592307816406286208998628034825342117067e-20', 9000, '2101803508860185758655355504354227603177');
  t('acosh', '1.' + '0'.repeat(30) + '3141592653589793238462643383279502884197169399375105820974944592307816406286208998628034825342117067', 7000, '8242379196901727924056852203168746663384');
  t('atanh', '0.' + '0'.repeat(15) + '3141592653'.repeat(230), 7000, '4917815138277127909139994612558793331286');
});
