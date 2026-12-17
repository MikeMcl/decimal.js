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

### hypothesis

Compares the results of `sqrt` and the exponential, logarithmic, trigonometric and hyperbolic
functions with those of the Python library mpmath, for random values. Requires Python 3.

See [hypothesis/README.txt](hypothesis/README.txt).
