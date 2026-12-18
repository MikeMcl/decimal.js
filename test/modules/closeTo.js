if (typeof T === 'undefined') require('../setup');

T('closeTo', function () {
  var x = new Decimal('1.00000001'),
    D = Decimal.clone({ precision: 2, rounding: Decimal.ROUND_DOWN });

  T.assertEqual(true, x.closeTo(1, '1e-8'));
  T.assertEqual(false, x.closeTo(1, '9.999e-9'));
  T.assertEqual(true, new Decimal(1).closeTo(x, new Decimal('1e-8')));
  T.assertEqual(true, new Decimal('-0.2').closeTo('0.1', 0.3));
  T.assertEqual(true, new Decimal(-0).closeTo(0, 0));
  T.assertEqual(false, x.closeTo(x, -1));
  T.assertEqual(false, x.closeTo(NaN, 1));
  T.assertEqual(false, x.closeTo(1, NaN));
  T.assertEqual(false, x.closeTo(Infinity, 1));
  T.assertEqual(false, new Decimal(Infinity).closeTo(Infinity, 1));
  T.assertEqual(true, new D('1.249').closeTo(1, '0.24'));
  T.assertEqual(false, new Decimal('1.249').closeTo(1, '0.24'));
});
