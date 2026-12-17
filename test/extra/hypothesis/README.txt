Random testing of the sqrt, exponential, logarithmic, trigonometric and hyperbolic functions of
decimal.mjs against the Python library mpmath.

This is optional, and is not run by `npm test`.

It was added in decimal PR #217
https://github.com/MikeMcl/decimal.js/pull/217

Requires Node.js and Python 3. Run the commands below from this directory.

Set up (once):

    python3 -m venv .venv
    .venv/bin/pip install -r requirements.txt

Run all the tests:

    .venv/bin/pytest error_hunt.py

Test a single function:

    .venv/bin/pytest "error_hunt.py::test_matches[sin]"

Each function is tested with up to 100,000 random values, so running all the tests may take a couple
of hours. For a quicker run, reduce `max_examples` in error_hunt.py.

It is decimal.mjs that is tested, so changes made to decimal.js must be copied to it first.
