if (typeof T === 'undefined') require('../setup');

T('Decimal', function () {

  Decimal.config({
    precision: 40,
    rounding: 4,
    toExpNeg: -9e15,
    toExpPos: 9e15,
    maxE: 9e15,
    minE: -9e15,
    crypto: false,
    modulo: 1
  });

  var t = function (coefficient, exponent, sign, n) {
    T.assertEqualProps(coefficient, exponent, sign, new Decimal(n));
  }

  if (typeof BigInt == 'function') {
    t([0], 0, 1, BigInt(0));
    t([1], 7, -1, BigInt('-10000000'));
    t([12345, 6789012, 3456000], 18, 1, BigInt('1234567890123456000'));
  }

  t([0], 0, 1, 0);
  t([0], 0, -1, -0);
  t([1], 0, -1, -1);
  t([10], 1, -1, -10);

  t([1], 0, 1, 1);
  t([10], 1, 1, 10);
  t([100], 2, 1, 100);
  t([1000], 3, 1, 1000);
  t([10000], 4, 1, 10000);
  t([100000], 5, 1, 100000);
  t([1000000], 6, 1, 1000000);

  t([1], 7, 1, 10000000);
  t([10], 8, 1, 100000000);
  t([100], 9, 1, 1000000000);
  t([1000], 10, 1, 10000000000);
  t([10000], 11, 1, 100000000000);
  t([100000], 12, 1, 1000000000000);
  t([1000000], 13, 1, 10000000000000);

  t([1], 14, -1, -100000000000000);
  t([10], 15, -1, -1000000000000000);
  t([100], 16, -1, -10000000000000000);
  t([1000], 17, -1, -100000000000000000);
  t([10000], 18, -1, -1000000000000000000);
  t([100000], 19, -1, -10000000000000000000);
  t([1000000], 20, -1, -100000000000000000000);

  t([1000000], -1, 1, 1e-1);
  t([100000], -2, -1, -1e-2);
  t([10000], -3, 1, 1e-3);
  t([1000], -4, -1, -1e-4);
  t([100], -5, 1, 1e-5);
  t([10], -6, -1, -1e-6);
  t([1], -7, 1, 1e-7);

  t([1000000], -8, 1, 1e-8);
  t([100000], -9, -1, -1e-9);
  t([10000], -10, 1, 1e-10);
  t([1000], -11, -1, -1e-11);
  t([100], -12, 1, 1e-12);
  t([10], -13, -1, -1e-13);
  t([1], -14, 1, 1e-14);

  t([1000000], -15, 1, 1e-15);
  t([100000], -16, -1, -1e-16);
  t([10000], -17, 1, 1e-17);
  t([1000], -18, -1, -1e-18);
  t([100], -19, 1, 1e-19);
  t([10], -20, -1, -1e-20);
  t([1], -21, 1, 1e-21);

  t([9], 0, 1, '9');
  t([99], 1, -1, '-99');
  t([999], 2, 1, '999');
  t([9999], 3, -1, '-9999');
  t([99999], 4, 1, '99999');
  t([999999], 5, -1, '-999999');
  t([9999999], 6, 1, '9999999');

  t([9, 9999999], 7, -1, '-99999999');
  t([99, 9999999], 8, 1, '999999999');
  t([999, 9999999], 9, -1, '-9999999999');
  t([9999, 9999999], 10, 1, '99999999999');
  t([99999, 9999999], 11, -1, '-999999999999');
  t([999999, 9999999], 12, 1, '9999999999999');
  t([9999999, 9999999], 13, -1, '-99999999999999');

  t([9, 9999999, 9999999], 14, 1, '999999999999999');
  t([99, 9999999, 9999999], 15, -1, '-9999999999999999');
  t([999, 9999999, 9999999], 16, 1, '99999999999999999');
  t([9999, 9999999, 9999999], 17, -1, '-999999999999999999');
  t([99999, 9999999, 9999999], 18, 1, '9999999999999999999');
  t([999999, 9999999, 9999999], 19, -1, '-99999999999999999999');
  t([9999999, 9999999, 9999999], 20, 1, '999999999999999999999');

  // Test base conversion.

  t = function (expected, n) {
    T.assertEqual(expected, new Decimal(n).valueOf());
  }

  function randInt() {
    return Math.floor(Math.random() * 0x20000000000000 / Math.pow(10, Math.random() * 16 | 0));
  }

  // Non-decimal strings are rounded to `precision`, so use a precision high enough for these exact
  // conversions.
  Decimal.set({ precision: 200 });

  // Test random integers against Number.prototype.toString(base).
  for (var k, i = 0; i < 127; i++) {
    k = randInt();
    t(k.toString(), '0b' + k.toString(2));
    k = randInt();
    t(k.toString(), '0B' + k.toString(2));
    k = randInt();
    t(k.toString(), '0o' + k.toString(8));
    k = randInt();
    t(k.toString(), '0O' + k.toString(8));
    k = randInt();
    t(k.toString(), '0x' + k.toString(16));
    k = randInt();
    t(k.toString(), '0X' + k.toString(16));
  }

  // Binary.
  t('0', '0b0');
  t('0', '0B0');
  t('-5', '-0b101');
  t('5', '+0b101');
  t('1.5', '0b1.1');
  t('-1.5', '-0b1.1');

  t('18181', '0b100011100000101.00');
  t('-12.5', '-0b1100.10');
  t('343872.5', '0b1010011111101000000.10');
  t('-328.28125', '-0b101001000.010010');
  t('-341919.144535064697265625', '-0b1010011011110011111.0010010100000000010');
  t('97.10482025146484375', '0b1100001.000110101101010110000');
  t('-120914.40625', '-0b11101100001010010.01101');
  t('8080777260861123367657', '0b1101101100000111101001111111010001111010111011001010100101001001011101001');

  // Octal.
  t('8', '0o10');
  t('-8.5', '-0O010.4');
  t('8.5', '+0O010.4');
  t('-262144.000000059604644775390625', '-0o1000000.00000001');
  t('572315667420.390625', '0o10250053005734.31');

  // Hex.
  t('1', '0x00001');
  t('255', '0xff');
  t('-15.5', '-0Xf.8');
  t('15.5', '+0Xf.8');
  t('-16777216.00000000023283064365386962890625', '-0x1000000.00000001');
  t('325927753012307620476767402981591827744994693483231017778102969592507', '0xc16de7aa5bf90c3755ef4dea45e982b351b6e00cd25a82dcfe0646abb');

  // A `p` exponent defines a power-of-two exponent. The value is rounded to `precision`
  // significant digits using rounding mode `rounding`.
  var tp = function (expected, str, sd, rm) {
    var D = Decimal.clone({ precision: sd, rounding: rm });
    T.assertEqual(expected, new D(str).toExponential());
  }

  // 2^-30 has 21 significant digits, so with a precision of 20 there is an exact tie.
  tp('9.3132257461547851563e-10', '0x1p-30', 20, 0);
  tp('9.3132257461547851562e-10', '0x1p-30', 20, 1);
  tp('9.3132257461547851563e-10', '0x1p-30', 20, 2);
  tp('9.3132257461547851562e-10', '0x1p-30', 20, 3);
  tp('9.3132257461547851563e-10', '0x1p-30', 20, 4);
  tp('9.3132257461547851562e-10', '0x1p-30', 20, 5);
  tp('9.3132257461547851562e-10', '0x1p-30', 20, 6);
  tp('9.3132257461547851563e-10', '0x1p-30', 20, 7);
  tp('9.3132257461547851562e-10', '0x1p-30', 20, 8);
  tp('9.31322574615478515625e-10', '0x1p-30', 40, 4);

  // The rounding digit is 5 and is followed by non-zero digits.
  tp('9.3132257461547851e-10', '0x1p-30', 17, 1);
  tp('9.3132257461547852e-10', '0x1p-30', 17, 4);
  tp('9.3132257461547852e-10', '0x1p-30', 17, 5);

  tp('2.98023223876953125e-8', '0x1p-25', 20, 4);
  tp('1.048576e+6', '0x1p20', 20, 4);
  tp('1.4757395258967641293e+20', '0x1p67', 20, 4);
  tp('1.2676506002282294015e+30', '0x1p100', 20, 4);
  tp('1.267650600228229401496703205376e+30', '0x1p100', 31, 4);
  tp('1.267650600228229401496703205376e+30', '0x1p100', 40, 4);
  tp('1.0715086071862673209e+301', '0x1p1000', 20, 4);
  tp('-9.3132257461547851563e-10', '-0x1p-30', 20, 0);
  tp('-9.3132257461547851563e-10', '-0x1p-30', 20, 4);

  // Other bases.
  tp('1.3969838619232177734e-9', '0b1.1p-30', 20, 4);
  tp('1.3969838619232177734e-9', '0o1.4p-30', 20, 4);
  tp('1.3969838619232177734375e-9', '0x1.8p-30', 40, 4);
  tp('3e+0', '0x1.8p1', 20, 4);
  tp('4.088e+3', '0xff.8p4', 20, 4);
  tp('1.6e+1', '0x1P+4', 20, 4);
  tp('1.6e+1', '0B1P+4', 20, 4);
  tp('1.6e+1', '0O2P+3', 20, 4);

  // Trailing zeros are absorbed into the exponent.
  tp('2.56e+2', '0x100p0', 20, 4);
  tp('1e+0', '0x1.00p0', 20, 4);
  tp('2.56e+2', '0x1.000p8', 20, 4);
  tp('0e+0', '0x0.0p100', 20, 4);
  tp('1.6e+1', '0x1P+4', 20, 4);

  // Each constructor uses its own precision and range.
  T.assertEqual('1.2677e+30', new (Decimal.clone({ precision: 5 }))('0x1p100').toExponential());
  T.assertEqual('1.267650600228229401496703205376e+30',
    new (Decimal.clone({ precision: 40 }))('0x1p100').toExponential());
  T.assertEqual('Infinity', new (Decimal.clone({ maxE: 1 }))('0x1p60').toString());
  T.assertEqual('0', new (Decimal.clone({ minE: -1 }))('0x1p-60').toString());

  Decimal.set({ precision: 40 });

  // Test parsing.

  var tx = function (fn, msg) {
    T.assertException(fn, msg);
  }

  // Invalid power-of-two exponents.
  tx(function () { new Decimal('0x1p') }, "'0x1p'");
  tx(function () { new Decimal('0x1p+') }, "'0x1p+'");
  tx(function () { new Decimal('0x1p1e5') }, "'0x1p1e5'");
  tx(function () { new Decimal('0x1p9007199254740992') }, "'0x1p9007199254740992'");
  tx(function () { new Decimal('0x1p' + '9'.repeat(20)) }, "'0x1p999...'");
  tx(function () { new Decimal('0b1p9007199254740992') }, "'0b1p9007199254740992'");
  tx(function () { new Decimal('0o7p9007199254740992') }, "'0o7p9007199254740992'");

  T.assertEqual('255', new Decimal('0xf_f').toString());
  T.assertEqual('2751', new Decimal('0xA_b_F').toString());
  T.assertEqual('-3.3671875', new Decimal('-0X1.A_Fp+1').toString());
  T.assertEqual('1048576', new Decimal('0x1p2_0').toString());
  tx(function () { new Decimal('0x_FF') }, "'0x_FF'");
  tx(function () { new Decimal('0xF__F') }, "'0xF__F'");
  tx(function () { new Decimal('0xF_.F') }, "'0xF_.F'");
  tx(function () { new Decimal('0xF_Fp+_1') }, "'0xF_Fp+_1'");
  tx(function () { new Decimal('0xF_Fp1_a') }, "'0xF_Fp1_a'");

  // Underscores between digits, including in an exponent.
  T.assertEqual('-1000.55', new Decimal('-1_000.5_5').toString());
  T.assertEqual('100000000000', new Decimal('1_0e1_0').toString());
  T.assertEqual('0.55', new Decimal('+.5_5').toString());
  T.assertEqual('1', new Decimal('0_1').toString());
  T.assertEqual('0.0125', new Decimal('1.2_5e-0_2').toString());
  T.assertEqual('2048', new Decimal('0b1_0p1_0').toString());
  T.assertEqual('0.001220703125', new Decimal('0B1.0_1p-1_0').toString());
  T.assertEqual('63', new Decimal('0o7_7').toString());
  T.assertEqual('15.875', new Decimal('0O1_7.7P-0_0').toString());
  T.assertEqual('-0.99609375', new Decimal('-0x.f_f').toString());
  T.assertEqual('0.86983865103684365749359130859375', new Decimal('0xD_E_A_D.B_E_E_Fp-1_6').toString());

  // Underscores not between digits.
  tx(function () { new Decimal('_1') }, "'_1'");
  tx(function () { new Decimal('1_') }, "'1_'");
  tx(function () { new Decimal('1__0') }, "'1__0'");
  tx(function () { new Decimal('-_1') }, "'-_1'");
  tx(function () { new Decimal('1_.5') }, "'1_.5'");
  tx(function () { new Decimal('1._5') }, "'1._5'");
  tx(function () { new Decimal('1_e5') }, "'1_e5'");
  tx(function () { new Decimal('1e_5') }, "'1e_5'");
  tx(function () { new Decimal('1e+_5') }, "'1e+_5'");
  tx(function () { new Decimal('1e5_') }, "'1e5_'");
  tx(function () { new Decimal('0_x1') }, "'0_x1'");
  tx(function () { new Decimal('0x1_') }, "'0x1_'");
  tx(function () { new Decimal('0x1_p1') }, "'0x1_p1'");
  tx(function () { new Decimal('0b_1') }, "'0b_1'");
  tx(function () { new Decimal('Infin_ity') }, "'Infin_ity'");

  // Underscores between digits that are invalid for the base, or between letters in a decimal value.
  tx(function () { new Decimal('0b1_2') }, "'0b1_2'");
  tx(function () { new Decimal('0o7_8') }, "'0o7_8'");
  tx(function () { new Decimal('1_a') }, "'1_a'");
  tx(function () { new Decimal('0x1_g') }, "'0x1_g'");

  // The error message shows the argument as given, including any sign.
  ['-0x1_g', '+1__0', '-1e', '-'].forEach(function (s) {
    var msg;
    try {
      new Decimal(s);
    } catch (e) {
      msg = e.message;
    }
    T.assertEqual('[DecimalError] Invalid argument: ' + s, msg);
  });

  t('NaN', NaN);
  t('NaN', -NaN);
  t('NaN', 'NaN');
  t('NaN', '-NaN');
  t('NaN', '+NaN');

  tx(function () {new Decimal(' NaN')}, "' NaN'");
  tx(function () {new Decimal('NaN ')}, "'NaN '");
  tx(function () {new Decimal(' NaN ')}, "' NaN '");
  tx(function () {new Decimal(' -NaN')}, "' -NaN'");
  tx(function () {new Decimal(' +NaN')}, "' +NaN'");
  tx(function () {new Decimal('-NaN ')}, "'-NaN '");
  tx(function () {new Decimal('+NaN ')}, "'+NaN '");
  tx(function () {new Decimal('.NaN')}, "'.NaN'");
  tx(function () {new Decimal('NaN.')}, "'NaN.'");

  t('Infinity', Infinity);
  t('-Infinity', -Infinity);
  t('Infinity', 'Infinity');
  t('-Infinity', '-Infinity');
  t('Infinity', '+Infinity');

  tx(function () {new Decimal(' Infinity')}, "' Infinity '");
  tx(function () {new Decimal('Infinity ')}, "'Infinity '");
  tx(function () {new Decimal(' Infinity ')}, "' Infinity '");
  tx(function () {new Decimal(' -Infinity')}, "' -Infinity'");
  tx(function () {new Decimal(' +Infinity')}, "' +Infinity'");
  tx(function () {new Decimal('.Infinity')}, "'.Infinity'");
  tx(function () {new Decimal('Infinity.')}, "'Infinity.'");

  t('0', 0);
  t('-0', -0);
  t('0', '0');
  t('-0', '-0');
  t('0', '0.');
  t('-0', '-0.');
  t('0', '0.0');
  t('-0', '-0.0');
  t('0', '0.00000000');
  t('-0', '-0.0000000000000000000000');

  tx(function () {new Decimal(' 0')}, "' 0'");
  tx(function () {new Decimal('0 ')}, "'0 '");
  tx(function () {new Decimal(' 0 ')}, "' 0 '");
  tx(function () {new Decimal('0-')}, "'0-'");
  tx(function () {new Decimal(' -0')}, "' -0'");
  tx(function () {new Decimal('-0 ')}, "'-0 '");
  tx(function () {new Decimal('+0 ')}, "'+0 '");
  tx(function () {new Decimal(' +0')}, "' +0'");
  tx(function () {new Decimal(' .0')}, "' .0'");
  tx(function () {new Decimal('0. ')}, "'0. '");
  tx(function () {new Decimal('+-0')}, "'+-0'");
  tx(function () {new Decimal('-+0')}, "'-+0'");
  tx(function () {new Decimal('--0')}, "'--0'");
  tx(function () {new Decimal('++0')}, "'++0'");
  tx(function () {new Decimal('.-0')}, "'.-0'");
  tx(function () {new Decimal('.+0')}, "'.+0'");
  tx(function () {new Decimal('0 .')}, "'0 .'");
  tx(function () {new Decimal('. 0')}, "'. 0'");
  tx(function () {new Decimal('..0')}, "'..0'");
  tx(function () {new Decimal('+.-0')}, "'+.-0'");
  tx(function () {new Decimal('-.+0')}, "'-.+0'");
  tx(function () {new Decimal('+. 0')}, "'+. 0'");
  tx(function () {new Decimal('.0.')}, "'.0.'");

  t('1', 1);
  t('-1', -1);
  t('1', '1');
  t('-1', '-1');
  t('0.1', '.1');
  t('0.1', '.1');
  t('-0.1', '-.1');
  t('0.1', '+.1');
  t('1', '1.');
  t('1', '1.0');
  t('-1', '-1.');
  t('1', '+1.');
  t('-1', '-1.0000');
  t('1', '1.0000');
  t('1', '1.00000000');
  t('-1', '-1.000000000000000000000000');
  t('1', '+1.000000000000000000000000');

  tx(function () {new Decimal(' 1')}, "' 1'");
  tx(function () {new Decimal('1 ')}, "'1 '");
  tx(function () {new Decimal(' 1 ')}, "' 1 '");
  tx(function () {new Decimal('1-')}, "'1-'");
  tx(function () {new Decimal(' -1')}, "' -1'");
  tx(function () {new Decimal('-1 ')}, "'-1 '");
  tx(function () {new Decimal(' +1')}, "' +1'");
  tx(function () {new Decimal('+1 ')}, "'+1'");
  tx(function () {new Decimal('.1.')}, "'.1.'");
  tx(function () {new Decimal('+-1')}, "'+-1'");
  tx(function () {new Decimal('-+1')}, "'-+1'");
  tx(function () {new Decimal('--1')}, "'--1'");
  tx(function () {new Decimal('++1')}, "'++1'");
  tx(function () {new Decimal('.-1')}, "'.-1'");
  tx(function () {new Decimal('.+1')}, "'.+1'");
  tx(function () {new Decimal('1 .')}, "'1 .'");
  tx(function () {new Decimal('. 1')}, "'. 1'");
  tx(function () {new Decimal('..1')}, "'..1'");
  tx(function () {new Decimal('+.-1')}, "'+.-1'");
  tx(function () {new Decimal('-.+1')}, "'-.+1'");
  tx(function () {new Decimal('+. 1')}, "'+. 1'");
  tx(function () {new Decimal('-. 1')}, "'-. 1'");
  tx(function () {new Decimal('1..')}, "'1..'");
  tx(function () {new Decimal('+1..')}, "'+1..'");
  tx(function () {new Decimal('-1..')}, "'-1..'");
  tx(function () {new Decimal('-.1.')}, "'-.1.'");
  tx(function () {new Decimal('+.1.')}, "'+.1.'");
  tx(function () {new Decimal('.-10.')}, "'.-10.'");
  tx(function () {new Decimal('.+10.')}, "'.+10.'");
  tx(function () {new Decimal('. 10.')}, "'. 10.'");

  t('123.456789', 123.456789);
  t('-123.456789', -123.456789);
  t('-123.456789', '-123.456789');
  t('123.456789', '123.456789');
  t('123.456789', '+123.456789');

  tx(function () {new Decimal(void 0)}, "void 0");
  tx(function () {new Decimal('undefined')}, "'undefined'");
  tx(function () {new Decimal(null)}, "null");
  tx(function () {new Decimal('null')}, "'null'");
  tx(function () {new Decimal({})}, "{}");
  tx(function () {new Decimal([])}, "[]");
  tx(function () {new Decimal(function () {})}, "function () {}");
  tx(function () {new Decimal(new Date)}, "new Date");
  tx(function () {new Decimal(new RegExp)}, "new RegExp");
  tx(function () {new Decimal('')}, "''");
  tx(function () {new Decimal(' ')}, "' '");
  tx(function () {new Decimal('nan')}, "'nan'");
  tx(function () {new Decimal('23e')}, "'23e'");
  tx(function () {new Decimal('e4')}, "'e4'");
  tx(function () {new Decimal('ff')}, "'ff'");
  tx(function () {new Decimal('0xg')}, "'oxg'");
  tx(function () {new Decimal('0Xfi')}, "'0Xfi'");
  tx(function () {new Decimal('++45')}, "'++45'");
  tx(function () {new Decimal('--45')}, "'--45'");
  tx(function () {new Decimal('9.99--')}, "'9.99--'");
  tx(function () {new Decimal('9.99++')}, "'9.99++'");
  tx(function () {new Decimal('0 0')}, "'0 0'");
});
