# Extra tests

These test programs are not run by `npm test`, as they are slow, use random values, or have other
dependencies. Run them after changing the functions they test, and before a release.

They can also be run by npm, from the root directory:

```bash
npm run test:slow
npm run test:exact
npm run test:mpmath
npm run test:mpfr
```

The last two have to be set up first, as described below. To use any options with npm, put `--` before
them, e.g. `npm run test:exact -- hypot sum -n 1000000`.

### slow.js

Runs the modules in `slow/`, which hold tests that are not in `test/modules` so that `npm test` stays
quick. As a guide, `npm test` should take less than a second on most machines, and no module in
`test/modules` much more than 100 ms. The modules in `slow/` are in the same format, and each can also
be run on its own. They hold most of the `acos`, `asin` and `atan` tests with a precision above 30 or
with long runs of zeros or nines after the rounding position, `tan` of arguments near pi/4 with 700 or
more digits, results of `ln`, `log` and `pow` with 1000 or more digits, results of `asinh`, `acosh` and
`atanh` with 7000 or more digits, and those of `sin`, `cos` and `tan` that need more than 1000 digits of
pi. They take about a second.

From the root directory:

```bash
node test/extra/slow
node test/extra/slow/atan
```

### exactTest.js

Compares the results of `plus`, `minus`, `times`, `div`, `mod`, `sum`, `hypot`, the roots, `pow` with an integer
power, and the methods that round, compare, format or convert a value, with those of exact calculations
that use BigInt. It is the only one of these programs that tests `sum` and `hypot` with more than two
arguments.

Each test has a random precision, up to 60, and a random rounding mode. Many of the arguments are chosen
so that the result is at, or very close to, a rounding boundary, and some have exponents that are close to
the limits. It also checks that the arguments are not changed.

Requires Node.js 18.3 or later. It takes about ten seconds.

From the root directory:

```bash
node test/extra/exactTest
node test/extra/exactTest hypot sum -n 1000000
node test/extra/exactTest --file decimal.mjs
node test/extra/exactTest --help
```

The seed is shown at the start of each run. To repeat a run, use `--seed` with the same options.

### mpmathTest.py

Compares the results of the trigonometric, hyperbolic, exponential, logarithmic and root functions, and
of `atan2`, `pow` and `log` (with a random base), with those of the Python library mpmath. It is
intended for large numbers of tests: with the default of four processes it can run tens of thousands a
second.

Each test has a random precision, up to 60, and a random rounding mode. Half of the arguments are random
and half are chosen so that the result is at or very close to a value with few digits, as that is where
incorrect rounding is most likely. For `pow` and `log`, some of the latter give an exact result, and a
quarter of the random `pow` arguments give a result whose exponent has up to 16 digits. It also checks
that the settings are not changed.

Requires Node.js, and Python 3 with mpmath (`pip install mpmath`).

From the root directory (all the functions are tested if none is given):

```bash
python3 test/extra/mpmathTest.py asin acos atan
python3 test/extra/mpmathTest.py sin -n 1000000 -j 8
python3 test/extra/mpmathTest.py ln -p 20 -r 4 --file decimal.mjs
python3 test/extra/mpmathTest.py -n 10000
python3 test/extra/mpmathTest.py --help
```

The seed is shown at the start of each run. To repeat a run, use `--seed` with the same options.

### mpfr/mpfrTest.js

Compares the results of the same functions, and of `rootn`, `hypot` and `div`, with those of the C library
[MPFR](https://www.mpfr.org). It is much faster than `mpmathTest.py`: with the default of four threads it can run about
50,000 tests a second.

The tests are chosen in much the same way, with random precisions and rounding modes. MPFR is called from
`mpfr/shim.zig`, which calculates thousands of results at a time. MPFR rounds in binary, and doesn't have the `HALF_UP`,
`HALF_DOWN`, `HALF_CEIL` and `HALF_FLOOR` rounding modes, so it is only used to find bounds on each result. The shim
does the rounding to decimal digits, and repeats a calculation with more bits until the rounding is certain.

Use `-e` to set the range of the exponents of the arguments: `-e 100` for -100 to 100, or `-e -5:20`, for example. It
applies to both arguments, except for the degree of `rootn` and the power of `pow`. If only part of the range can be
used for a function, as for `asin`, that part is shown with the results.

Otherwise, about one in a thousand of the random arguments has an extreme exponent. MPFR can't calculate some of those
results, because of the limits on its exponents and on the number of bits used. They are counted but not checked. See
[limitations.md](mpfr/limitations.md) for the details, with examples.

Each test for which the results differ, or for which MPFR fails for any other reason but decimal.js doesn't, is shown as
code that can be run, followed by both results. Only the first few are shown for each function, unless `--show` is used.
With `-w` they are all added to the file `mpfr/mpfrFailures.txt` instead, which is created if necessary.

Requires Node.js 18.3 or later, and [Zig](https://ziglang.org/download/) 0.17. On Windows, building the shim downloads
MPFR and GMP. On other systems they must be installed first, for example by `apt install libmpfr-dev` or
`brew install mpfr`.

To install [Koffi](https://koffi.dev), which is used to call the shim, and to build the shim:

```bash
cd test/extra/mpfr
npm install
zig build
```

Then, from the root directory (all the functions are tested if none is given):

```bash
node test/extra/mpfr/mpfrTest
node test/extra/mpfr/mpfrTest asin acos atan
node test/extra/mpfr/mpfrTest sin -n 1000000 -j 8
node test/extra/mpfr/mpfrTest ln -p 20 -r 4 --file decimal.mjs
node test/extra/mpfr/mpfrTest div -e 100 -p 20
node test/extra/mpfr/mpfrTest -n 1000000 --write
node test/extra/mpfr/mpfrTest --help
```

The seed is shown at the start of each run. To repeat a run, use `--seed` with the same options.
