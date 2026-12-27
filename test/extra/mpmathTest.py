"""
Compare the results of decimal.js with those of the Python library mpmath, for random values.

This script starts Node.js to run decimal.js, and several processes to make use of the processor's cores.
See README.md in this directory for what is required.

    python3 mpmathTest.py
    python3 mpmathTest.py asin acos atan
    python3 mpmathTest.py sin -n 1000000 -j 6
    python3 mpmathTest.py ln -p 20 -r 4 --file ../../decimal.mjs
    python3 mpmathTest.py --help

Half of the arguments are random and half are chosen so that the result is at or very close to a value with few
digits, as that is where incorrect rounding is most likely. For pow and log, some of the latter give an exact result.
"""
import argparse
from fractions import Fraction
import json
import os
import random
import subprocess
import sys
import tempfile
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))

# Function: (least and greatest exponent, whether x may be negative, inverse function or None).
FUNCTIONS = {
    'sin':   (-99, 99, True, 'asin'),
    'cos':   (-99, 99, True, 'acos'),
    'tan':   (-99, 99, True, 'atan'),
    'asin':  (-99, -1, True, 'sin'),
    'acos':  (-99, -1, True, 'cos'),
    'atan':  (-99, 99, True, 'tan'),
    'sinh':  (-99, 15, True, 'asinh'),
    'cosh':  (-99, 15, True, 'acosh'),
    # For x >= 1000, tanh(x) has more nines than the limit in expected(), which would then give 1.
    'tanh':  (-99, 2, True, 'atanh'),
    'asinh': (-99, 99, True, 'sinh'),
    'acosh': (0, 99, False, 'cosh'),
    'atanh': (-99, -1, True, 'tanh'),
    'exp':   (-99, 2, True, 'ln'),
    'ln':    (-99, 99, False, 'exp'),
    'log10': (-99, 99, False, 'exp10'),
    'log2':  (-99, 99, False, 'exp2'),
    'sqrt':  (-99, 99, False, 'square'),
    'cbrt':  (-99, 99, False, 'cube'),
    'atan2': (-30, 30, True, None),
    'pow':   (-5, 5, False, None),
    # log(x, base).
    'log':   (-99, 99, False, None),
}

# The number of tests for which Node.js is started each time.
BATCH = 5000

# The greatest y, if it isn't 10, for which f(x) = y is used to find a value of x.
MAX_RESULT = {'sin': 1, 'cos': 1, 'tanh': 1, 'asin': 1.57, 'atan': 1.57, 'acos': 3.14}

# The program run by Node.js. Each line of the input file is a function, its arguments, the precision and the
# rounding mode. It writes a line for each result to the output file, and checks that the settings are kept.
NODE = '''
  var D,
    fs = require('fs'),
    files = process.argv.slice(1),
    module = { exports: {} },
    src = fs.readFileSync(files[0], 'utf8');

  // An ES module can't be evaluated by Function.
  src = src.replace('export var Decimal', 'var Decimal').replace('export default', 'module.exports =');
  new Function('module', 'exports', src)(module, module.exports);
  D = module.exports;

  function test(line) {
    var r,
      a = line.split(' '),
      fn = a.shift(),
      rm = +a.pop(),
      pr = +a.pop();

    D.set({ precision: pr, rounding: rm, defaults: true });
    try {
      r = D[fn].apply(D, a).toExponential();
    } catch (e) {
      r = 'threw ' + e.message;
    }
    return D.precision === pr && D.rounding === rm && D.minE === -9e15 && D.maxE === 9e15
      ? r : r + ' and changed the settings';
  }

  fs.writeFileSync(files[2], fs.readFileSync(files[1], 'utf8').trim().split(/\\r?\\n/).map(test).join('\\n'));
'''


# ---------------------------------------- Run the tests ----------------------------------------- #


def worker(options, directory):
    """Run the tests, writing a line of JSON to stdout for each failure and for the progress made."""
    in_file = os.path.join(directory, 'in')
    out_file = os.path.join(directory, 'out')

    from mpmath import mp
    from mpmath.libmp import to_digits_exp

    rnd = random.Random(options.seed)
    emit = lambda **message: print(json.dumps(message), flush=True)

    mp_functions = {
        'log2': lambda x: mp.log(x, 2),
        'exp10': lambda x: mp.power(10, x),
        'exp2': lambda x: mp.power(2, x),
        'square': lambda x: x * x,
        'cube': lambda x: x * x * x,
        'pow': mp.power,
        'log': mp.log,
    }
    get = lambda name: mp_functions.get(name) or getattr(mp, name)

    def digits_of(value, count):
        """Return the sign, the first `count` digits, and the exponent of the first digit, of `value`."""
        sign, digits, e = to_digits_exp(value._mpf_, count + 5)
        return sign == '-', digits[:count], e

    def text(negative, digits, e):
        digits = digits.rstrip('0')
        return '%s%s%se%+d' % ('-' if negative else '', digits[0], '.' + digits[1:] if digits[1:] else '', e)

    def random_value(least, greatest, signed, max_digits=40):
        digits = str(rnd.randrange(1, 10 ** rnd.randint(1, max_digits)))
        return text(signed and rnd.random() < 0.5, digits, rnd.randint(least, greatest))

    def exact_text(value):
        """Return the Fraction `value`, whose denominator has no prime factors but 2 and 5, as text."""
        k = 0
        while (value * 10 ** k).denominator != 1:
            k += 1
        digits = str(abs(value.numerator * 10 ** k // value.denominator))
        return text(value < 0, digits, len(digits) - 1 - k)

    def random_args(fn):
        least, greatest, signed, _ = FUNCTIONS[fn]
        if fn == 'pow':
            x = random_value(least, greatest, False, 10)
            if rnd.random() < 0.75 or mp.mpf(x) == 1:
                return x, str(rnd.randint(-500, 500) / 10)
            # A result whose exponent has up to 16 digits.
            with mp.workdps(30):
                y = mp.mpf(10) ** (rnd.random() * 15.9) / mp.log10(mp.mpf(x))
                y = text(*digits_of(y if rnd.random() < 0.5 else -y, rnd.randint(1, 20)))
            return x, y
        if fn == 'log':
            while True:
                base = random_value(-3, 3, False, rnd.randint(1, 20))
                if mp.mpf(base) != 1:
                    return random_value(least, greatest, False), base
        if fn == 'atan2':
            return random_value(least, greatest, True), random_value(least, greatest, True)
        # Use a small range of exponents for half of the values, as otherwise most are extreme.
        if rnd.random() < 0.5:
            least, greatest = max(least, -3), min(greatest, 3)
        return random_value(least, greatest, signed), ''

    def hard_args(fn, pr):
        """Return x rounded to a random number of digits, where f(x) has at most pr + 1 digits."""
        signed, inverse = FUNCTIONS[fn][2:]
        if fn == 'atan2':
            if rnd.random() < 0.5:
                return hard_args('atan', pr)[0], '1'
            # A tiny quotient with a run of zeros in its digits, unless it is recurring.
            digits = '%d%s%d' % (rnd.randint(1, 999), '0' * rnd.randint(0, 60), rnd.randint(1, 9))
            return text(rnd.random() < 0.5, digits, rnd.randint(-60, -5)), rnd.choice('12357')
        if fn == 'pow':
            return hard_pow_args(pr)
        if fn == 'log':
            return hard_log_args(pr)
        if not inverse:
            return random_args(fn)
        while True:
            y = rnd.randrange(1, 10 ** rnd.randint(1, pr + 1))
            e = rnd.randint(-5, 0)
            y = text(False, str(y), e)
            if float(y) >= MAX_RESULT.get(fn, 10) or fn == 'cosh' and float(y) <= 1:
                continue
            with mp.workdps(pr + 100):
                x = get(inverse)(mp.mpf(y))
                negative, digits, e = digits_of(x, rnd.randint(1, pr + 60))
            # x may be zero or, if it has few digits, at the end of the domain.
            if (not digits.strip('0') or fn in ('asin', 'acos', 'atanh') and e >= 0 or
                    fn == 'acosh' and (e < 0 or digits.strip('0') == '1')):
                continue
            # The result for -x has the same digits, except for these.
            if signed and fn not in ('acos', 'exp') and rnd.random() < 0.5:
                negative = not negative
            return text(negative, digits, e), ''

    def exact_power():
        """Return s, p and q such that s^q and p/q are terminating decimals."""
        s = Fraction(rnd.choice(['2', '3', '5', '7', '11', '12', '1.5', '0.5', '2.5', '0.2', '1.1', '0.03', '13.7']))
        q = rnd.choice([1, 2, 4, 5, 8, 10, 16, 20, 25, 50])
        p = rnd.choice([-1, 1]) * rnd.randint(1, 60)
        return s, p, q

    def hard_pow_args(pr):
        """Return x and y, where x^y is exact, or is very close to a value with at most pr + 1 digits."""
        if rnd.random() < 0.25:
            s, p, q = exact_power()
            return exact_text(s ** q), exact_text(Fraction(p, q))
        u = rnd.random()
        if u < 0.4:
            y = str(rnd.randint(-500, 500) / 10 or 1)
        elif u < 0.7:
            y = str(rnd.choice([-1, 1]) * rnd.randrange(1, 10 ** rnd.randint(1, 6)))
        else:
            # An integer y too large for the integer path, or a large y with a fraction part.
            y = rnd.randrange(2 ** 53, 2 ** 60) if u < 0.9 else rnd.randrange(1, 10 ** 20) / 10 ** rnd.randint(1, 10)
            y = text(*digits_of(mp.mpf(y) * rnd.choice([-1, 1]), 30)) if u >= 0.9 else str(y * rnd.choice([-1, 1]))
        target = str(rnd.randrange(1, 10 ** rnd.randint(1, pr + 1)))
        if rnd.random() < 0.5:
            target += '5'
        target = text(False, target, rnd.randint(-20, 20))
        with mp.workdps(pr + 100):
            x = mp.power(mp.mpf(target), 1 / mp.mpf(y))
            negative, digits, e = digits_of(x, rnd.randint(pr + 10, pr + 50))
        # A negative x with an odd integer y.
        negative = 'e' not in y and '.' not in y and int(y) % 2 == 1 and rnd.random() < 0.5
        return text(negative, digits, e), y

    def hard_log_args(pr):
        """Return x and base, where log(x, base) is exact, or very close to a value with at most pr + 1 digits."""
        if rnd.random() < 0.25:
            s, p, q = exact_power()
            # s^p must be a terminating decimal.
            n = s.numerator
            while n % 2 == 0 or n % 5 == 0:
                n //= 2 if n % 2 == 0 else 5
            return exact_text(s ** (p if n == 1 else abs(p))), exact_text(s ** q)
        while True:
            base = random_value(-3, 3, False, rnd.randint(1, 20))
            if mp.mpf(base) != 1:
                break
        t = text(rnd.random() < 0.5, str(rnd.randrange(1, 10 ** rnd.randint(1, pr + 1))), rnd.randint(-5, 2))
        with mp.workdps(pr + 100):
            x = mp.power(mp.mpf(base), mp.mpf(t))
            if not x or abs(mp.log10(x)) > 1e6:
                return hard_log_args(pr)
            negative, digits, e = digits_of(x, rnd.randint(pr + 10, pr + 50))
        return text(False, digits, e), base

    def rounded(negative, digits, e, pr, rm, inexact):
        """Return the value rounded to pr digits. The digits are truncated if it is inexact."""
        digits = digits.ljust(pr + 1, '0')
        head, tail = digits[:pr], digits[pr:]
        more = inexact or tail[1:].strip('0') != ''
        if rm < 4:
            up = (more or tail[0] != '0') and (rm == 0 or rm == (3 if negative else 2))
        elif tail[0] == '5' and not more:
            up = rm == 4 or rm == 6 and int(head[-1]) % 2 == 1 or rm == (8 if negative else 7)
        else:
            up = tail[0] >= '5'
        if up:
            head = str(int(head) + 1)
            e += len(head) - pr
        return text(negative, head, e)

    def expected(fn, args, pr, rm):
        """Return f(args) correctly rounded, using as many digits as it takes to be certain."""
        f = get(fn)
        size = sum(len(a) + abs(int(a.partition('e')[2] or 0)) for a in args)
        # Enough extra digits that the conversion of the arguments to binary has no effect.
        extra = 30 + size
        # The result is taken to be exact if no difference from a short value is found in this many digits.
        # tanh(999) has 867 nines, and 0.5^50 to the power of an integer can have over 1000 digits.
        limit = pr + 50 + 3 * size + {'tanh': 900, 'pow': 1200}.get(fn, 0)
        count = pr + 20
        while True:
            with mp.workdps(count + extra):
                value = f(*[mp.mpf(a) for a in args])
                if not value:
                    return '0e+0'
                negative, digits, e = digits_of(value, count)
            tail = digits[pr:]
            rest = tail[1:]
            # Not certain if the digits after the rounding position, or after the first, are all 0 or all 9.
            if rest.strip('0') and rest.strip('9'):
                return rounded(negative, digits, e, pr, rm, True)
            if count >= limit:
                # Exact, but mpmath may give it as 1.999...
                if rest[0] == '9':
                    digits = digits.rstrip('9')
                    e += not digits
                    digits = digits[:-1] + str(int(digits[-1]) + 1) if digits else '1'
                return rounded(negative, digits.rstrip('0'), e, pr, rm, False)
            count = min(count * 2, limit)

    for fn in options.functions:
        done = wrong = reported = 0
        start = time.time()
        while done < options.number:
            tests = []
            for _ in range(min(BATCH, options.number - done)):
                pr = options.precision or rnd.randint(1, options.max_precision)
                rm = rnd.randint(0, 8) if options.rounding is None else options.rounding
                args = hard_args(fn, pr) if len(tests) % 2 else random_args(fn)
                tests.append(([a for a in args if a], pr, rm))
            with open(in_file, 'w') as file:
                file.write('\n'.join('%s %s %d %d' % (fn, ' '.join(args), pr, rm) for args, pr, rm in tests))

            # Calculate the expected results while Node.js is calculating the actual ones.
            with subprocess.Popen(['node', '-e', NODE, options.file, in_file, out_file]) as node:
                wanted = [expected(fn, *test) for test in tests]
            if node.returncode:
                sys.exit('Node.js failed')
            with open(out_file) as file:
                actuals = file.read().split('\n')
            if len(actuals) != len(tests):
                sys.exit('Node.js returned %d results for %d tests' % (len(actuals), len(tests)))

            for (args, pr, rm), want, actual in zip(tests, wanted, actuals):
                if actual != want and not actual == '-' + want == '-0e+0':
                    wrong += 1
                    if reported < options.show:
                        reported += 1
                        emit(fail=[fn, args, pr, rm, actual, want])
            done += len(tests)
            emit(fn=fn, done=done, wrong=wrong, seconds=time.time() - start)


# ------------------------------------- Start the processes -------------------------------------- #


def main():
    parser = argparse.ArgumentParser(
        description='Compare decimal.js with mpmath. The functions are: ' + ' '.join(FUNCTIONS))
    add = parser.add_argument
    add('functions', nargs='*', choices=list(FUNCTIONS) + ['all'], default='all', metavar='function',
        help='the functions to test (all)')
    add('-n', '--number', type=int, default=100000, help='number of tests of each function (100000)')
    add('-j', '--jobs', type=int, default=4, help='number of processes (4)')
    add('-p', '--precision', type=int, help='use only this precision')
    add('-m', '--max-precision', type=int, default=60, help='otherwise use a precision of 1 to this (60)')
    add('-r', '--rounding', type=int, choices=range(9), metavar='0-8', help='use only this rounding mode')
    add('-s', '--seed', type=int, help='repeat the tests of an earlier run that had the same options')
    add('--show', type=int, default=3, help='number of failures to show for each function and process (3)')
    add('--file', default=os.path.join(HERE, '..', '..', 'decimal.js'), help='decimal.js or decimal.mjs')
    add('--worker', action='store_true', help=argparse.SUPPRESS)
    options = parser.parse_args()

    if 'all' in options.functions:
        options.functions = list(FUNCTIONS)
    if options.worker:
        with tempfile.TemporaryDirectory() as directory:
            return worker(options, directory)
    if options.jobs < 1 or options.number < 1 or options.max_precision < 1:
        parser.error('the number of tests, processes and digits must be at least 1')
    if not os.path.isfile(options.file):
        parser.error('file not found: ' + options.file)

    import mpmath
    seed = random.randrange(10 ** 6) if options.seed is None else options.seed
    file = os.path.abspath(options.file)
    jobs = min(options.jobs, options.number)
    print('%s with mpmath %s: %d tests of each function, %d processes, seed %d' % (
        os.path.basename(file), mpmath.__version__, options.number, jobs, seed))

    processes = []
    for job in range(jobs):
        command = [sys.executable, os.path.abspath(__file__), *options.functions, '--worker', '--file', file,
                   '-n', str(options.number // jobs + (job < options.number % jobs)),
                   '-m', str(options.max_precision), '-s', str(seed * 1000 + job), '--show', str(options.show)]
        if options.precision:
            command += ['-p', str(options.precision)]
        if options.rounding is not None:
            command += ['-r', str(options.rounding)]
        processes.append(subprocess.Popen(command, stdout=subprocess.PIPE, text=True))

    lock = threading.Lock()
    progress = {}
    tty = sys.stdout.isatty()
    start = time.time()

    def read(job, process):
        for line in process.stdout:
            with lock:
                try:
                    message = json.loads(line)
                except ValueError:
                    print(line, end='')
                    continue
                if 'fail' in message:
                    fn, args, pr, rm, actual, wanted = message['fail']
                    print('%s\n  %s(%s)  precision %d, rounding %d\n    decimal.js %s\n    mpmath     %s' % (
                        '\r' + ' ' * 60 if tty else '', fn, ', '.join(args), pr, rm, actual, wanted))
                    continue
                progress[job, message['fn']] = message
                total = sum(m['done'] for m in progress.values())
                if tty:
                    print('\r%d tests, %d per second ' % (total, total / (time.time() - start)), end='', flush=True)

    threads = [threading.Thread(target=read, args=item, daemon=True) for item in enumerate(processes)]
    try:
        for thread in threads:
            thread.start()
        for process in processes:
            process.wait()
        for thread in threads:
            thread.join()
    except KeyboardInterrupt:
        for process in processes:
            process.kill()
        print('\nStopped')

    if tty:
        print('\r' + ' ' * 60 + '\r', end='')
    failed = any(process.returncode for process in processes)
    for fn in options.functions:
        results = [m for (_, name), m in progress.items() if name == fn]
        done = sum(m['done'] for m in results)
        wrong = sum(m['wrong'] for m in results)
        failed = failed or wrong > 0 or done < options.number
        print('%-6s %9d tests, %d wrong' % (fn, done, wrong))
    print('%.0f seconds' % (time.time() - start))
    sys.exit(1 if failed else 0)


main()
