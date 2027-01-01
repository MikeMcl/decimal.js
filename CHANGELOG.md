#### 11.0.0
* Unreleased

**Changes that may affect existing code**
* #257 `cmp`, `eq`, `gt`, `gte`, `lt` and `lte` now have an optional second argument, `tolerance`, so don't pass them directly to an array method. Use `array.map((n) => x.eq(n))`, not `array.map(x.eq, x)`.
* `max` and `min` with no arguments now return `-Infinity` and `Infinity`, and `sum` returns `0`, rather than throwing.
* `hypot`, `max`, `min` and `sum` now throw for an invalid argument in any position, and #299 `toFraction` for an invalid `maxDenominator` even if the value is `NaN` or infinite.
* #280 #294 The sign of the result of `mod` now follows the `modulo` mode when it is zero or the divisor is infinite, e.g. `-6 mod 3` is now `-0`.
* `sqrt(-0)` is now `0`, not `-0`.
* #287 `toNearest` now ignores the sign of its first argument. Previously, a negative value reversed the direction of the `CEIL`, `FLOOR`, `HALF_CEIL` and `HALF_FLOOR` rounding modes.
* #310 `log` with a base less than 1 now returns `Infinity` for zero and `-Infinity` for `Infinity`. Previously, the signs were the wrong way round.
* #300 `toExponential`, `toFixed` and `toPrecision` no longer return `'Infinity'` when rounding takes the value beyond `maxE`.
* #285 Non-decimal string values with a `p` exponent are now correctly rounded to `precision`.
* The constructor now accepts an object, except an array, whose string value is a valid number, e.g. a *bignumber.js* number or a Decimal from another copy of this library. It no longer accepts any object that has the `toStringTag` of a Decimal.

**Added**
* #251 `toFormat`, which was removed in v5.0.0, is restored. It returns the value as a string with grouped digits, e.g. `'1,234,567.89'`. The format can be set by the new `format` configuration property, or for each call.
* #156 `rootn`, which returns the nth root.
* #256 `toBigInt`.
* `idiv`, as the shorter alias of `dividedToIntegerBy`. The previous alias, `divToInt`, is deprecated but still works.
* `ln`, `log`, `log2`, `log10`, `pow` and the trigonometric methods are no longer limited by the 1025-digit precision of the internal constants LN10 and PI, and no longer throw if that precision is exceeded. The constants are now calculated when needed.
* `cos`, `sin` and `tan` accept a value with an exponent of up to 10000, rather than throwing if it is more than about 1000.
* `toDecimalPlaces`, `toFixed` and `toFormat` accept a negative number of decimal places.
* `hypot`, `max`, `min` and `sum` accept an array of values.
* #293 Underscores as separators between hexadecimal digits that are letters.
* The error for an invalid argument has a `value` property, which is the argument.
* #234 TypeScript: *decimal.d.mts*, for the ES module.

**Fixed**
* #267 #271 #272 #275 #284 #291 #296 Every method that rounds to `precision` is now always correctly rounded.
* #97 #266 #268 #270 An error during a calculation, even a stack overflow, no longer affects later results. Constructors, Decimals and `Decimal.prototype` can now be frozen.
* #301 #304 #305 Incorrect results, or methods never returning, when a value was close to or beyond `minE` or `maxE`.
* #302 `mod`, `cbrt`, `sqrt`, `toFraction` and the hyperbolic methods being very slow, or never returning, for some arguments with a large exponent or many digits.
* #269 `random` throwing for more than 114688 digits when `crypto` is `true`, and returning values below `minE`.
* `config` and `set` now change nothing if any value is invalid, and #298 `clone` accepts a frozen object.

**Faster**
* `times`, and so most other methods, e.g. with a `precision` of `20`, `times` is about 1.3 times as fast, `exp`, `ln`, `log`, `acosh`, `asinh`, `atanh`, and `pow` with a non-integer power, two to three times, and `acos`, `asin`, `atan` and `atan2` over six times. The gain is much greater at higher precisions, e.g. with a `precision` of `100`, over five times and over 20 times.
* #309 `minus` when many of the leading digits cancel, especially for values with more than about 100000 digits.

**Documentation**
* #193 How to use degrees with the trigonometric methods, and security considerations.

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
* #203 Preserve licence comment after bundling.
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
* Removed base-88 serialisation format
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
