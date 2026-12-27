# Limitations

There are some results of decimal.js that `mpfrTest.js` can't check, because MPFR can't calculate them or would take too
long. They aren't counted as wrong, but the number of them is shown for each function.

With the default options on Windows they are about 3 in 10,000 of the tests, or 7,392 in a run of 24 million. The
arguments of nearly all of them have extreme exponents. An error in decimal.js that only affects such results wouldn't
be found. On Linux there are about a quarter as many.

There are three reasons:

| Reason               | Cause                                                        | Shown on the console |
|:---------------------|:-------------------------------------------------------------|:---------------------|
| `OutOfExponentRange` | An argument or the result is too large or too small for MPFR | Only the number      |
| `TooManyBits`        | More than about a million bits would be needed               | Only the number      |
| `WrongInMpfr`        | MPFR is known to give the wrong result                       | Yes                  |

To avoid them, use the `-e` option to limit the exponents of the arguments. There are none with `-e 7`. With `-e 100`
there are some for `sinh`, `cosh` and `exp` only.

The examples below show the results of decimal.js with its default settings, a `precision` of 20 and a `rounding` of 4.

The results are correct.

## OutOfExponentRange

On Windows, the exponent of an MPFR value has only 32 bits, so the greatest value is about `1e+323228496` and the least
is about `1e-323228496`. The limits of decimal.js are `1e+9000000000000000` and `1e-9000000000000000`.

An argument may be out of range:

```js
Decimal.sqrt('4e400000000')                  // 2e+200000000
Decimal.sin('1e-400000000')                  // 1e-400000000
Decimal.atan('1e400000000')                  // 1.5707963267948966192
Decimal.ln('1e1000000000')                   // 2302585092.994045684
Decimal.hypot('3e400000000', '4e400000000')  // 5e+400000000
```

Or only the result may be:

```js
Decimal.div('1e200000000', '3e-200000000')   // 3.3333333333333333333e+399999999
Decimal.pow('1.6', '2e9')                    // 2.0504517855199371642e+408239965
Decimal.exp('1e9')                           // 8.002981770660972533e+434294481
Decimal.exp('-1e9')                          // 1.2495342719210132809e-434294482
Decimal.cosh('8e74')                         // Infinity
```

On 64-bit Linux the exponent has 64 bits, which is more than decimal.js needs. Of these examples, only `cosh` still
gives this error, as the result is too large even for that, and `sin` gives `TooManyBits`. The others can be checked.
The tests haven't been run on macOS.

## TooManyBits

The shim repeats a calculation with twice as many bits until the rounding is certain, but it doesn't use more than
1,048,576 bits, which is about 315,000 digits.

### The result is very close to a value with few digits

For example, `sin(1e-1000000)` is less than `1e-1000000`, but only by about `1.7e-3000001`. Its first two million digits
are all nines, and MPFR has to calculate more than that to find on which side of `1e-1000000` it is.

```js
Decimal.sin('1e-1000000')                    // 1e-1000000
Decimal.cos('1e-1000000')                    // 1
Decimal.exp('1e-1000000')                    // 1
Decimal.tanh('1e6')                          // 1
Decimal.hypot('3e1000000', '4')              // 3e+1000000
Decimal.atan2('1e-1000000', '2')             // 5e-1000001
```

With a `precision` of 20, this happens for:

| Functions                                               | Arguments                                              |
|:--------------------------------------------------------|:-------------------------------------------------------|
| `sin` `tan` `asin` `atan` `sinh` `tanh` `asinh` `atanh` | Below about `1e-90000`, with few digits                |
| `cos` `cosh`                                            | Below about `1e-90000`                                 |
| `exp`                                                   | Below about `1e-180000`                                |
| `tanh`                                                  | Above about 200,000                                    |
| `hypot`                                                 | Exponents differ by over 90,000, larger has few digits |
| `atan2`                                                 | Quotient below about `1e-90000`, with few digits       |

Here "few digits" means no more than one above the `precision`. If there are more then the rounding is already certain,
so this can be checked with a `precision` of 5, but not with 20:

```js
Decimal.sin('1.23456789e-1000000')           // 1.23456789e-1000000
```

### An argument is very large

An argument above about `1e+315000` needs too many bits before the point.

```js
Decimal.exp('1e400000')                      // Infinity
Decimal.exp('-1e400000')                     // 0
Decimal.sinh('1e400000')                     // Infinity
Decimal.pow('3e400000', '2.5')               // 1.5588457268119895642e+1000001
```

For `pow`, this is a limitation of the shim rather than of MPFR. It allows for the size of both arguments, although only
that of the second matters.

## WrongInMpfr

On Windows, `asinh` of MPFR 4.2.2 is wrong if the argument is above about `1e+161614248` or below about `-1e+161614248`.
The square of the argument is then too large for it, and it gives `ln(x)` instead of `ln(2x)`.

```js
Decimal.asinh('1e200000000')                 // 460517019.29195631736

// MPFR gives                                   460517018.59880913680
```

## Limits on the exponents

The `-e` option doesn't use exponents above these:

| Functions           | Greatest exponent | Reason                                                                |
|:--------------------|:------------------|:----------------------------------------------------------------------|
| `sin` `cos` `tan`   | 900               | decimal.js throws an error, as it needs more digits of pi than it has |
| `sinh` `cosh` `exp` | 16                | The result is always infinite, or zero for `exp`                      |
| `tanh`              | 3                 | MPFR is slow, as it needs many more bits                              |

It also doesn't apply to the degree of `rootn` or to the power of `pow`.

## The sign of zero

The sign of a result of zero isn't compared. For example, `Decimal.log('1', '0.5')` is `0`, but MPFR gives `-0`, as the
quotient of `ln(1)` and `ln(0.5)`.
