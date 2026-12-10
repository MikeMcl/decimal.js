if (typeof T === 'undefined') require('../setup');

T('sum', function () {
  var expected;

  function t() {
    T.assertEqualDecimal(expected, Decimal.sum.apply(Decimal, arguments));
  }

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

  // Cancellation across widely separated scales (see #283).
  expected = new Decimal('0.5');
  t('1e30', '0.5', '-1e30');
  t('1e30', '-1e30', '0.5');
  t('0.5', '1e30', '-1e30');
  t('1e1000000000', '0.5', '-1e1000000000');
  t('1e30', '1e30', '-2e30', '0.5');

  expected = new Decimal('-0.5');
  t('-1e30', '-0.5', '1e30');
  t('-1e30', '1e30', '-0.5');

  // Multi-word borrow chains and leading-word cancellation.
  T.assertEqualDecimal(new Decimal('1'), Decimal.sum('1e14', '-99999999999999'));
  T.assertEqualDecimal(new Decimal('0.5'), Decimal.sum('1e14', '-99999999999999.5'));
  T.assertEqualDecimal(new Decimal('0.8'), Decimal.sum('1e14', '0.3', '-99999999999999.5'));
  T.assertEqualDecimal(new Decimal('1.2'), Decimal.sum('1e14', '0.7', '-99999999999999.5'));
  T.assertEqualDecimal(new Decimal('1e-7'), Decimal.sum('1e7', '-9999999.9999999'));
  T.assertEqualDecimal(new Decimal('1.00000009999999'), Decimal.sum('1e7', '1e-7', '1e-14', '-9999999', '-2e-14'));

  // Low-order rounding direction after tiny terms interact across scales.
  var D5 = Decimal.clone({ defaults: true, precision: 5, rounding: Decimal.ROUND_HALF_UP });
  T.assertEqual('12345', D5.sum('12344.5', '-1e-40', '1e-35').toString());
  T.assertEqual('12345', D5.sum('1e-35', '-1e-40', '12344.5').toString());
  T.assertEqual('12344', D5.sum('12344.5', '1e-40', '-1e-35').toString());
  T.assertEqual('12344', D5.sum('-1e-35', '1e-40', '12344.5').toString());

  // Exact ties after cancelling tiny perturbations.
  var D5e = Decimal.clone({ defaults: true, precision: 5, rounding: Decimal.ROUND_HALF_EVEN });
  T.assertEqual('12344', D5e.sum('12344.5', '1e-40', '-1e-40').toString());
  T.assertEqual('12346', D5e.sum('12345.5', '1e-40', '-1e-40').toString());

  // Sticky rounding across huge exponent gaps.
  var D5u = Decimal.clone({ defaults: true, precision: 5, rounding: Decimal.ROUND_HALF_UP });
  var D5d = Decimal.clone({ defaults: true, precision: 5, rounding: Decimal.ROUND_DOWN });
  T.assertEqual('1e+1000000000', D5u.sum('1e1000000000', '-1').toString());
  T.assertEqual('9.9999e+999999999', D5d.sum('1e1000000000', '-1').toString());

  // All 9 rounding modes with tiny perturbations around halfway points.
  var rmExpectedPosUp = ['12345', '12344', '12345', '12344', '12345', '12345', '12345', '12345', '12345'];
  var rmExpectedPosDown = ['12345', '12344', '12345', '12344', '12344', '12344', '12344', '12344', '12344'];
  var rmExpectedNegUp = ['-12345', '-12344', '-12344', '-12345', '-12345', '-12345', '-12345', '-12345', '-12345'];
  var rmExpectedNegDown = ['-12345', '-12344', '-12344', '-12345', '-12344', '-12344', '-12344', '-12344', '-12344'];
  for (var rm = 0; rm <= 8; rm++) {
    var Drm = Decimal.clone({ defaults: true, precision: 5, rounding: rm });
    T.assertEqual(rmExpectedPosUp[rm], Drm.sum('12344.5', '1e-40').toString());
    T.assertEqual(rmExpectedPosDown[rm], Drm.sum('12344.5', '-1e-40').toString());
    T.assertEqual(rmExpectedNegUp[rm], Drm.sum('-12344.5', '-1e-40').toString());
    T.assertEqual(rmExpectedNegDown[rm], Drm.sum('-12344.5', '1e-40').toString());
  }

  // Signed zeros.
  var D0 = Decimal.clone({ defaults: true });
  var Dfloor = Decimal.clone({ defaults: true, rounding: Decimal.ROUND_FLOOR });
  T.assertEqual('-0', D0.sum(-0, -0).valueOf());
  T.assertEqual('0', Dfloor.sum(0, 0).valueOf());
  T.assertEqual('-0', Dfloor.sum(0, -0).valueOf());
  T.assertEqual('0', D0.sum(0, -0).valueOf());
  T.assertEqual('-0', Dfloor.sum('1e30', '-1e30').valueOf());
  T.assertEqual('0', D0.sum('1e30', '-1e30').valueOf());

  // Overflow and underflow boundaries.
  T.assertEqual('9e+9000000000000000', D0.sum('9e9000000000000000', '9e9000000000000000', '-9e9000000000000000').toString());
  T.assertEqual('Infinity', D0.sum('9e9000000000000000', '9e9000000000000000').toString());
  T.assertEqual('1e-9000000000000000', D0.sum('1e30', '1e-9000000000000000', '-1e30').toString());
});