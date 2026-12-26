#### 11.0.0
* Unreleased
* #256 Add `toBigInt`. It returns the value rounded to an integer using rounding mode `rounding`, or `null` if the value is `NaN` or infinite. The method is only defined if the environment supports `BigInt`.
* #251 Restore `toFormat`, which was removed in v5.0.0, with the format set by a new `format` configuration property and/or an `options` argument. It replaces the separate *toFormat* library. Unlike that library, a `format` property on a Decimal instance is not used.
* `toDecimalPlaces`, `toFixed` and `toFormat` now accept a negative number of decimal places, down to `-1e9`, to round to a multiple of a power of ten, e.g. `new Decimal(1250).toFixed(-2)` is `'1300'`. The `min` and `max` of the `toFormat` array form can also be negative.
* #156 Add `rootn`. It returns the `n`th root of the value, correctly rounded, where `n` is an integer from `1` to `1e9`. It is more accurate than using `pow` with an exponent of `1/n`, and is much faster unless `n` is very large.
* #257 Add an optional `tolerance` argument to `cmp`, `eq`, `gt`, `gte`, `lt` and `lte`. Values that differ by no more than `tolerance` are considered to be equal, e.g. `new Decimal('1.00000001').eq(1, 1e-8)` is `true`. A second argument was previously ignored, so if one of these methods is itself passed to an array method, e.g. `array.map(x.eq, x)`, the array index is now used as the tolerance. Use `array.map((n) => x.eq(n))` instead.
* `hypot`, `max`, `min` and `sum` now accept either the values as arguments or a single array of values. Only an array is expanded, and only when it is the sole argument.
* `max` and `min` with no values now return `-Infinity` and `Infinity`, as `Math.max` and `Math.min` do, rather than throwing.
* `max`, `min` and `hypot` now throw for an invalid argument in any position. A `NaN` previously ended the comparison in `max` and `min`, and an infinite argument ended `hypot`, before the remaining arguments were converted.
* TypeScript: declare the array overloads of `hypot`, `max`, `min` and `sum` in both `decimal.d.ts` and `decimal.global.d.ts`, name the value parameters `x` (was `n`) and the rest parameters `...x`, and rename `max_denominator` to `maxDenominator`.
* #234 TypeScript: add *decimal.d.mts* for the ES module, so that `import Decimal from 'decimal.js'` type-checks under `"moduleResolution": "node16"` or `"nodenext"`. It re-exports the declarations of *decimal.d.ts*.
* #291 Fix `sum` losing precision when large terms cancel. The intermediate summations are now exact, so the result does not depend on the order of the arguments.
* `sum` now throws for an invalid argument in any position. Previously an argument following a `NaN`, or following infinities of both signs, was never converted and so could pass unchecked.
* `sum` with no arguments now returns `0` rather than throwing.
* Fix #285: non-decimal string values with a `p` exponent are now correctly rounded to `precision` significant digits using rounding mode `rounding`, and `maxE` and `minE` are respected. They were previously sometimes parsed inexactly, or rounded to the precision of the wrong Decimal constructor.
* Document that non-decimal string values are rounded to `precision`, unlike decimal string values.
* #266 #268 #270 Fix the global state not being restored when an error is thrown. `precision` and/or `rounding` were left changed when `atan2`, `atanh`, `cos`, `pow`, `sin` or `tan` exceeded the precision limit, and results were no longer rounded after an invalid argument was passed to `hypot`.
* `config` and `set` now leave all settings unchanged if any value is invalid. Previously the values before the invalid one were applied.
* `hypot` now applies `maxE` and `minE` to its arguments before the calculation, as `sum` does.
* Fix `atanh` sometimes rounding incorrectly due to its result being rounded twice.
* Fix #280: the sign of a zero returned by `mod` now depends on the `modulo` mode rather than on `rounding`. With the default `modulo`, it is the sign of the dividend, as with JavaScript's `%`, so `-6 mod 3` is now `-0`.
* #294 The sign of the result of `mod` now also follows the `modulo` mode when the divisor is infinite. With the default `modulo` the dividend is still returned, but if `modulo` is `3`, for example, `5 mod -Infinity` is now `-Infinity`, as in Python, rather than `5`.
* Fix #284: `tan` losing digits for arguments near an odd multiple of pi/2.
* Fix `cos`, `sin` and `tan` losing digits for arguments, usually integers, that are extremely close to a multiple of pi/2. The working precision now depends on how close the argument is, which also makes the methods faster for arguments with many digits.
* Fix `sin` sometimes rounding incorrectly, even to a value beyond `1` or `-1`, when the result is extremely close to `1` or `-1` and `rounding` is a directed rounding mode.
* Fix `cos`, `sin` and `tan` sometimes rounding incorrectly for arguments close to one that has a short result, e.g. `tan(pi/4) = 1` or `sin(5pi/6) = 0.5`. If the rounding digits are all zeros or nines, etc. the result is now recalculated with more digits.
* `cos`, `sin` and `tan` are now always correctly rounded. The result is recalculated with more digits until the rounding is certain, using calculated error bounds, or a precision limit error is thrown if that would exceed the precision of pi. The maximum precision is up to 3 digits lower as a result.
* Fix `cos`, `sin` and `tan` sometimes returning incorrect results, or never returning, when `minE` is close to zero.
* #296 Fix `cos` and `sin` sometimes returning a result with the wrong sign for arguments above 3e+7, when the integer part of the argument divided by pi ends in at least seven zeros, e.g. `sin(31415927)`.
* #296 Fix `pow` sometimes returning an incorrect result when an operand is zero or infinite and the other can't be represented as a JavaScript number, losing the sign of a negative zero result, and rounding incorrectly in a directed rounding mode when the result is extremely close to `1`.
* #269 Fix `random` throwing when `crypto` is `true` and more than 114688 digits are requested, by keeping within the Web Crypto limit for a single `getRandomValues` call.
* #267 Fix `acos`, `asin`, `atan` and `atan2` sometimes rounding incorrectly when the result is a multiple of pi/4. If `rounding` was `ROUND_CEIL` or `ROUND_FLOOR`, negative results were rounded in the wrong direction.
* Fix `atan` of `Infinity` or `-Infinity` throwing a `TypeError`, and leaving the global state changed, when `precision` is greater than 1021. It now throws a precision limit error, as `asin(1)` does.
* #271 Fix `log` and `log10` sometimes rounding incorrectly with a half rounding mode when the result is within a long run of nines or zeros of a rounding boundary.
* #271 Fix `log2`, and `log` to base 2, sometimes rounding incorrectly when the result is within a long run of nines or zeros of a rounding boundary. An argument close to an integer power of 2 could be rounded as if it were one, e.g. `log2(2^69 - 1)` gave `69` instead of `68.999` with `precision` 5 and `ROUND_DOWN`.
* #272 #275 Fix `exp` sometimes rounding incorrectly when the result is very close to a rounding boundary. The calculation was extended by at most 30 digits, after which an unresolved result was rounded anyway.
* #293 Accept underscores as separators between hexadecimal digits, including the letters `a` to `f`, e.g. `0xFF_FF`. As before, underscores are accepted only between two digits, and can also be used in the exponent of a decimal or non-decimal value.
* The error message for an invalid string argument now shows the string as given. Previously any leading `+` or `-` sign was omitted, and any underscores between digits were removed, e.g. `-1_2a` was shown as `12a`.
* #298 Fix `clone` throwing for a frozen object, and no longer add the settings that are not specified to the object passed in. A setting given as `undefined` now takes the value of the parent constructor, as an omitted one does, rather than being left unset.
* #299 `toFraction` now throws for an invalid `maxDenominator` when the Decimal is `NaN` or infinite, as `toDecimalPlaces`, `toFixed`, `toSignificantDigits` and `toNearest` do.
* Fix `random` returning a value below `minE` rather than zero. Such a value was not equal to zero, but became zero in any calculation, e.g. with `minE` `-3`, `random()` could return `0.00083`, for which `isZero()` was `false` but `times(1)` was `0`.
* #300 `toExponential`, `toFixed` and `toPrecision` no longer return `'Infinity'` when rounding takes the value beyond `maxE`, e.g. with `maxE` `1`, `new Decimal('99.5').toFixed(0)` is now `'100'` and `toExponential(0)` is `'1e+2'`. As with `toBinary`, `toHex` and `toOctal`, the exponent limits do not apply to the rounding of these string results.
* #301 Fix `mod` returning `Infinity` or `-Infinity` rather than the remainder when the product of the quotient and the divisor, an intermediate value, was beyond `maxE`. This could happen when the quotient was rounded away from zero, e.g. with `maxE` `2` and `modulo` `9`, `-999 mod 600` gave `Infinity` instead of `201`.
* #302 Fix `mod` being very slow, or throwing and leaving later results unrounded, when the exponent of the dividend is very much greater than that of the divisor. E.g. `1e1000000 mod 3` took several seconds, and `1e1000000000 mod 3` threw a `RangeError` after several more. The dividend is now first reduced modulo twice the divisor.
* #304 #305 Fix `pow` with a negative integer exponent returning `Infinity`, `-Infinity` or zero when the result is within the range set by `minE` and `maxE` but `x^-n` is not, e.g. with `minE` `-2`, `0.5^-10` gave `Infinity` instead of `1024`.
* Fix `atan`, `asin`, `acos` and `atan2` never returning when `maxE` is small or `minE` is close to zero, e.g. `atan(100)` with `maxE` `3`, or `atan(0.001)` with `minE` `-4`. This also happened with the default limits for an argument extremely close to them, e.g. `atan('1e4500000000000001')`.
* Fix `cosh`, `sinh` and `tanh` never returning for some small arguments when `minE` is close to zero, e.g. `cosh(0.0283)` with `minE` `-2`.
* Fix `acos`, `acosh`, `asin`, `asinh`, `atan2`, `atanh` and `tanh` returning zero, `Infinity`, `NaN` or an inaccurate result when an intermediate value was beyond `minE` or `maxE`, e.g. with `maxE` `3`, `tanh(20)` gave `NaN`, and with `minE` `-4`, `asin(0.99999)` gave `1.5707863267448964526` instead of `1.5663241871131086921`.
* Fix `sin`, `cos` and `tan` returning an incorrect non-zero result when a negative result was below `minE`, e.g. with `minE` `-1`, `precision` `1` and `rounding` `0`, `cos(-7.87)` gave `-1` instead of `-0`.
* Fix `tanh` being very slow for a large argument, and returning `NaN` for one above about `1e16`. If the absolute value of the argument is greater than `(precision + 2) * ln(10) / 2 + 0.35`, the result is now worked out without calculating `sinh`, e.g. `tanh(3000)` and `tanh(1e20)` return `1` at once.
* `cosh` and `sinh` now return `Infinity` or `-Infinity` at once if the absolute value of the argument is greater than `(maxE + 4) * ln(10)`, rather than calculating a result that overflows. E.g. `cosh(1e20)` previously never returned, and with `maxE` `308`, `cosh(200000)` took about half a second.
* #193 Document how to use degrees with the trigonometric methods.
* #97 An unexpected error during a calculation, e.g. a stack overflow, no longer affects later results. Previously, it could leave `precision`, `rounding`, `minE` or `maxE` changed, or later results unrounded. No calculation now changes the settings of a constructor, even temporarily, so a constructor can be frozen, as can a Decimal and its digits.
* `Decimal.prototype` can now be frozen. Previously, no Decimal could be created afterwards.
* The constructor, and so any method argument, now accepts an object of another type, except an array, if its string value is a valid number, e.g. a *bignumber.js* number, or a Decimal created by any other copy or version of this library.
* The constructor and `isDecimal` no longer accept any object that has the `toStringTag` property of a Decimal. Previously, for example, an object parsed from untrusted JSON was accepted, and the string value of the Decimal created from it could include HTML.
* The error thrown when the constructor, or a method such as `plus`, cannot convert an argument to a Decimal now has a `value` property, which is the argument itself.
* Document security considerations: untrusted input, denial of service, and changes made by other code.
* Fix `ln` sometimes rounding incorrectly for an argument with an exponent of `1.5e15` or more, or `-1.5e15` or less, when the result is extremely close to a rounding boundary.
* Fix `log10` returning `NaN` when `maxE` is `0`, as the base, `10`, became `Infinity`.
* Fix `pow` and `tanh` sometimes returning an incorrect result, or throwing a `TypeError`, when `minE` or `maxE` was changed after the Decimal was created and its value is now beyond them.
* `sqrt(-0)` now returns `0` rather than `-0`, as an even root is never negative. This differs from `Math.sqrt`, but is consistent with `pow(-0, 0.5)`.
* `cbrt` and `sqrt` now share an implementation, which is faster, particularly at higher precisions.
* Fix `cbrt` never returning, or returning a result with the wrong exponent, for some arguments with an exponent beyond about `6.755e15` or `-6.755e15`, e.g. `cbrt('1e6800000000000000')`.
* Fix `cbrt` and `sqrt` being very slow for an argument with a long run of nines that is extremely close to a value with a short root, e.g. `cbrt` of `0.999...` with 5000 nines took 49 seconds.
* Fix `toFraction` being very slow, or throwing a `RangeError` and leaving `precision` changed and later results unrounded, for an extremely small value. If a maximum denominator is specified and the nearest fraction is clearly zero, it is now returned at once, e.g. `1e-1000000000` with a maximum denominator of `100`. Otherwise, a precision limit error is thrown if more than 1e+9 digits of precision would be required.
* `acos`, `asin` and `atan` are now always correctly rounded. The result is recalculated with more digits until the rounding is certain, using calculated error bounds.
* `acos`, `asin` and `atan` are now faster, e.g. over three times as fast with a `precision` of `20`, and over 200 times as fast with a `precision` of `1000`.
* `atan` no longer throws a precision limit error for a finite argument of `1e4500000000000000` or more, or `-1e4500000000000000` or less, when `precision` is greater than 1021.
* `atan2` is now always correctly rounded. Previously `y/x` was rounded to a few more digits than `precision` before its arctangent was calculated, and the rounding of the result was not checked, e.g. with `precision` `3` and `ROUND_UP`, `atan2(2.010000000000007e-48, 5)` gave `4.02e-49` instead of `4.03e-49`.
* `atan2` is now faster, e.g. over three times as fast with a `precision` of `20`, and over 200 times as fast with a `precision` of `1000`.
* `atan2` no longer throws a precision limit error for finite non-zero arguments when `x` is negative and `precision` is greater than 1021.
* Fix `sin` and `atan` of `1e-9000000000000000` returning `0` instead of `1e-9000000000000000`, unless rounding towards zero, and returning a value such as `0.0001` if rounding away from zero. The same applied to `-1e-9000000000000000`. The result just below the argument underflowed to zero before it was rounded.
* `acosh`, `asinh` and `atanh` are now always correctly rounded. As with `acos`, `asin` and `atan`, the result is recalculated with more digits until the rounding is certain, using calculated error bounds. Previously `asinh` and `atanh` were sometimes rounded incorrectly, e.g. with `precision` `20` and `ROUND_UP`, `asinh(-1e-30)` gave `-1.0000000000000000001e-30` instead of `-1e-30`, and with `ROUND_HALF_UP`, `atanh(0.4)` gave `0.42364893019360180685` instead of `0.42364893019360180686`.
* `acosh`, `asinh` and `atanh` no longer throw a precision limit error when `precision` is greater than about 1010, as they no longer use `ln`.
* `acosh`, `asinh` and `atanh` are now faster at higher precisions, e.g. about 5 to 12 times as fast with a `precision` of `500`, and 11 to 17 times as fast with a `precision` of `1000`, but can be slower at low precisions, e.g. about 0.7 to 1.4 times as fast with a `precision` of `20`.
* Fix `acosh`, `asinh` and `atanh` being very slow, or throwing a `RangeError`, for an argument with a large exponent or many digits. E.g. `asinh('1e-100000')` and `asinh('1e100000')` took about 12 seconds, `acosh('1e100000')` about 6 seconds, and `asinh('1e9000000000000000')` threw a `RangeError`.
* `cosh`, `sinh` and `tanh` are now always correctly rounded, as `acosh`, `asinh` and `atanh` are. Previously `tanh` was rounded incorrectly for about one in eight random arguments, mostly with a directed rounding mode, e.g. with `precision` `5` and `ROUND_FLOOR`, `tanh(1e-200)` gave `1e-200` instead of `9.9999e-201`, and with `minE` `-8` and `ROUND_DOWN`, `tanh(1e-8)` gave `1e-8` instead of `0`. `cosh` and `sinh` did not check that the rounding was certain.
* `cosh`, `sinh` and `tanh` are now faster, e.g. with a `precision` of `20`, `cosh` and `sinh` are about 1.3 to 3 times as fast, and `tanh` about 1.7 to 3.5 times. The gain at higher precisions is greatest for an argument with many digits, e.g. with a `precision` of `500` and a 500-digit argument, `cosh` and `sinh` are over 15 times as fast, and `tanh` over 25 times.
* Fix `cosh`, `sinh` and `tanh` being very slow, or never returning, for an argument with a large exponent, an argument with many digits, or a tiny argument. E.g. `sinh(1e6)` took about 46 seconds, `sinh` and `cosh` of a 10000-digit argument about 20 seconds and `tanh` about 40, and `tanh('1e-9000000000000000')` never returned.
* Fix `cosh` and `sinh` returning `Infinity` or `-Infinity` for some finite results when `maxE` is very large, e.g. with `maxE` `7840699620833250`, `sinh('18053878065574710.381')` gave `Infinity` instead of `7.405130162399485794e+7840699620833250`. The overflow limit `(maxE + 2) * ln(10)`, calculated as a JavaScript number, could be lower than the argument at which the result overflows.
* Fix `pow` sometimes rounding incorrectly for an integer exponent, when the result is very close to a rounding boundary. The values calculated by exponentiation by squaring were truncated, and the result was rounded without checking that the rounding was certain, which was least reliable for large exponents, e.g. with `precision` `5` and `ROUND_HALF_UP`, `pow('1.00000000000000033377694838049525718', 6746869392724852)` gave `9.5062` instead of `9.5063`, and with `precision` `50` and `ROUND_UP`, `pow(5, -130)` gave `1.3611294676837538538534984297270728458240000000001e-91` instead of the exact `1.361129467683753853853498429727072845824e-91`. The result is now recalculated with more digits until the rounding is certain.
* `pow` and `log` are now always correctly rounded, as every other method that rounds to `precision` is. Previously a result within a run of about 15 nines or zeros of a rounding boundary was rounded as if it were exact, e.g. `log('4503599627370502', '1048576')` gave `2.6` instead of `2.7` with `precision` `2` and `ROUND_CEIL`, and `pow(28, '6.166675020000903537297764507632802193308677149')` gave `839756321.64088511` instead of `839756321.64088510999` with `precision` `20` and `ROUND_DOWN`. A result is now recalculated with more digits until the rounding is certain, and an exact result, e.g. `pow(2.25, 1.5)` or `log(8, 0.25)`, is recognised as exact.
* Fix `pow` sometimes rounding incorrectly for a non-integer or large exponent when the result is close to `1`, or its exponent has more than about 14 digits, as not enough digits were calculated, e.g. `pow('0.6722494854926349', '-0.24')` gave `1.1` instead of `1.2` with `precision` `2` and `ROUND_CEIL`.
* Fix `pow` returning `Infinity` for a finite result when the base is so close to `1` that it is `1` as a JavaScript number and the exponent is too large to be one, e.g. `pow(1 + 1e-333, 1e310)` gave `Infinity` instead of `1`.
* The precision limit of `log` is up to 5 digits higher. That of `pow` with a non-integer or large exponent is now `1013` digits less the number of digits of the integer part of `y*ln(x)`, which is up to 5 digits lower for a result whose exponent has 15 or 16 digits. Near the limit, a result that is extremely close to a rounding boundary may now throw a precision limit error rather than be rounded, possibly incorrectly.
* `log`, `log2` and `log10` are now faster, e.g. about 1.5 times as fast with a `precision` of `20`, and over three times as fast with a `precision` of `500`. At lower precisions, this is partly because the result is first calculated with 5 fewer digits.
* `times` is now faster, and so the methods that rely on it are too. For operands with as many digits as `precision`, `times` is about 1.3 times as fast with a `precision` of `20`, over twice as fast with a `precision` of `50`, and about 5 times as fast with a `precision` of `500`, at which `exp` is over twice as fast, and `ln` and `pow` about three times.

#### 10.6.0
* 06/07/2025
* Add `BigInt` support to TypeScript definitions

#### 10.5.0
* 23/01/2025
* #216 TypeScript: instantiation without `new` keyword
* #181 Support `BigInt`
* #241 Match `Math.max` and `Math.min` negative zero handling
* #217 Compute `acos` with less cancellation near `x = 1`

#### 10.4.3
* 04/12/2022
* #211 Remove `toStringTag` declaration for type compatibility.

#### 10.4.2
* 12/10/2022
* #209 Correct return type.

#### 10.4.1
* 16/09/2022
* #205 Add './decimal' subpath to *package.json* `exports`.

#### 10.4.0
* 14/08/2022
* #201 Add `exports` field to *package.json*.
* #203 Preserve license comment after bundling.
* #198 Use type predicate on `isDecimal`.

#### 10.3.1
* 25/06/2021
* Remove minified versions. Refresh *README*.

#### 10.3.0
* 22/06/2021
* Support underscores as separators.
* #101 Add `Decimal.clamp` method.
* #161 Fix Decimal instances deemed plain objects.
* #100 Add `Decimal.sum` method.
* #146 `Symbol.for` to `Symbol['for']` for IE8.
* #132 Fix possible infinite loop when `minE` is very low.
* #180 Accept Decimals of different origin.
* Update Typescript definitions.
* Update minification examples in *README*.
* Add minified versions for both *decimal.js* and *decimal.mjs*.
* Add *files* field to *package.json*, and remove build script.

#### 10.2.1
* 28/09/2020
* Correct `sqrt` initial estimate.

#### 10.2.0
* 08/05/2019
* #128 Workaround V8 `Math.pow` change.
* #93 Accept `+` prefix when parsing string values.
* #129 Fix typo.

#### 10.1.1
* 27/02/2019
* Check `Symbol` properly.

#### 10.1.0
* 26/02/2019
* #122 Add custom `util.inspect()` function.
* Add `Symbol.toStringTag`.
* #121 Constructor: add range check for arguments of type number and Decimal.
* Remove premable from uglifyjs build script.
* Move *decimal.min.js.map* to root directory.

#### 10.0.2
* 13/12/2018
* #114 Remove soureMappingURL from *decimal.min.js*.
* Remove *bower.json*.

#### 10.0.1
* 24/05/2018
* Add `browser` field to *package.json*.

#### 10.0.0
* 10/03/2018
* #88 `toNearest` to return the nearest multiple in the direction of the rounding mode.
* #82 #91 `const` to `var`.
* Add trigonometric precision limit explanantion to documentation.
* Put global ts definitions in separate file (see *bignumber.js* #143).

#### 9.0.1
* 15/12/2017
* #80 Typings: correct return type.

#### 9.0.0
* 14/12/2017
* #78 Typings: remove `toFormat`.

#### 8.0.0
* 10/12/2017
* Correct typings: `toFraction` returns `Decimal[]`.
* Type-checking: add `Decimal.isDecimal` method.
* Enable configuration reset with `defaults: true`.
* Add named export, Decimal, to *decimal.mjs*.

#### 7.5.1
* 03/12/2017
* Remove typo.

#### 7.5.0
* 03/12/2017
* Use TypeScript declarations outside modules.

#### 7.4.0
* 25/11/2017
* Add TypeScript typings.

#### 7.3.0
* 26/09/2017
* Rename *decimal.es6.js* to *decimal.mjs*.
* Amend  *.travis.yml*.

#### 7.2.4
* 09/09/2017
* Update docs regarding `global.crypto`.
* Fix `import` issues.

#### 7.2.3
* 27/06/2017
* Bugfix: #58 `pow` sometimes throws when result is `Infinity`.

#### 7.2.2
* 25/06/2017
* Bugfix: #57 Powers of -1 for integers over `Number.MAX_SAFE_INTEGER`.

#### 7.2.1
* 04/05/2017
* Fix *README* badges.

#### 7.2.0
* 09/04/2017
* Add *decimal.es6.js*

#### 7.1.2
* 05/04/2017
* `Decimal.default` to `Decimal['default']` IE8 issue

#### 7.1.1
* 10/01/2017
* Remove duplicated for-loop
* Minor refactoring

#### 7.1.0
* 09/11/2016
* Support ES6 imports.

#### 7.0.0
* 09/11/2016
* Remove `require('crypto')` - leave it to the user
* Default `Decimal.crypto` to `false`
* Add `Decimal.set` as `Decimal.config` alias

#### 6.0.0
* 30/06/2016
* Removed base-88 serialization format
* Amended `toJSON` and removed `Decimal.fromJSON` accordingly

#### 5.0.8
* 09/03/2016
* Add newline to single test results
* Correct year

#### 5.0.7
* 29/02/2016
* Add decimal.js-light link
* Remove outdated example from docs

#### 5.0.6
* 22/02/2016
* Add bower.json

#### 5.0.5
* 20/02/2016
* Bugfix: #26 wrong precision applied

#### 5.0.4
* 14/02/2016
* Bugfix: #26 clone

#### 5.0.3
* 06/02/2016
* Refactor tests

#### 5.0.2
* 05/02/2016
* Added immutability tests
* Minor *decimal.js* clean-up

#### 5.0.1
* 28/01/2016
* Bugfix: #20 cos mutates value
* Add pi info to docs

#### 5.0.0
* 25/01/2016
* Added trigonometric functions and `cubeRoot` method
* Added most of JavaScript's `Math` object methods as Decimal methods
* Added `toBinary`, `toHexadecimal` and `toOctal` methods
* Added `isPositive` method
* Removed the 15 significant digit limit for numbers
* `toFraction` now returns an array of two Decimals, not two strings
* String values containing whitespace or a plus sign are no longer accepted
* `valueOf` now returns `'-0'` for minus zero
* `comparedTo` now returns `NaN` not `null` for comparisons with `NaN`
* `Decimal.max` and `Decimal.min` no longer accept an array
* The Decimal constructor and `toString` no longer accept a base argument
* Binary, hexadecimal and octal prefixes are now recognised for string values
* Removed `Decimal.errors` configuration property
* Removed `toFormat` method
* Removed `Decimal.ONE`
* Renamed `exponential` method to `naturalExponential`
* Renamed `Decimal.constructor` method to `Decimal.clone`
* Simplified error handling and amended error messages
* Refactored the test suite
* `Decimal.crypto` is now `undefined` by default, and the `crypto` object will be used if available
* Major internal refactoring
* Removed *bower.json*

#### 4.0.2
* 20/02/2015 Add bower.json. Add source map. Amend travis CI. Amend doc/comments

#### 4.0.1
* 11/12/2014 Assign correct constructor when duplicating a Decimal

#### 4.0.0
* 10/11/2014 `toFormat` amended to use `Decimal.format` object for more flexible configuration

#### 3.0.1
* 8/06/2014 Surround crypto require in try catch. See issue #5

#### 3.0.0
* 4/06/2014 `random` simplified. Major internal changes mean the properties of a Decimal must now be considered read-only

#### 2.1.0
* 4/06/2014 Amend UMD

#### 2.0.3
* 8/05/2014 Fix NaN toNumber

#### 2.0.2
* 30/04/2014 Correct doc links

#### 2.0.1
* 10/04/2014 Update npmignore

#### 2.0.0
* 10/04/2014 Add `toSignificantDigits`
* Remove `toInteger`
* No arguments to `ceil`, `floor`, `round` and `trunc`

#### 1.0.1
* 07/04/2014 Minor documentation clean-up

#### 1.0.0
* 02/04/2014 Initial release
