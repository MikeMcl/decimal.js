# Extra tests

These test programs are not run by `npm test`, as they are slow, use random values, or have other
dependencies. Run them after changing the functions they test, and before a release.

### powSqrt.js

Compares `pow(0.5)` with `sqrt()`, which are calculated by different methods, for 10,000 random
values, each with a random precision and rounding mode. It takes about ten seconds.

From the root directory:

```bash
node test/extra/powSqrt
```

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

From the root directory:

```bash
python3 test/extra/mpmathTest.py asin acos atan
python3 test/extra/mpmathTest.py sin -n 1000000 -j 8
python3 test/extra/mpmathTest.py ln -p 20 -r 4 --file decimal.mjs
python3 test/extra/mpmathTest.py all -n 10000
python3 test/extra/mpmathTest.py --help
```

The seed is shown at the start of each run. To repeat a run, use `--seed` with the same options.
