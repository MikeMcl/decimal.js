//! A batch interface to MPFR, which is called by mpfrTest.js.
//!
//! MPFR rounds to a number of bits, and has no equivalent of four of the rounding modes of decimal.js. So here it
//! is only used to find bounds on a result, and the rounding to a number of decimal digits is done afterwards:
//!
//!  1. Unless an argument is exact in binary, it is replaced by the binary values just below and just above it.
//!  2. The function's values at those points give a lower and an upper bound on the result.
//!  3. If the digits of the bounds are the same as far as the rounding position and the digit after it, then so are
//!     those of the result. If not, either the result is exactly the value with that many digits which is between
//!     the bounds, and that is checked using integers, or the calculation is repeated with twice as many bits.
//!
//! So, if MPFR is correct, the rounding of each result is certain to be correct.

const std = @import("std");
const c = @import("c");

const gpa = std.heap.c_allocator;

/// The number of extra digits calculated at first, so that a calculation rarely has to be repeated.
const guard_digits = 15;

/// The result is not found if it needs more bits than this.
const max_bits = 1 << 20;

/// The default limit on the exponents of decimal.js. A result beyond it becomes Infinity or zero.
const max_exponent = 9_000_000_000_000_000;

const Function = enum {
    // zig fmt: off
    sin, cos, tan, asin, acos, atan,
    sinh, cosh, tanh, asinh, acosh, atanh,
    exp, ln, log10, log2, sqrt, cbrt,
    rootn, atan2, hypot, div, pow, log,
    // zig fmt: on

    fn hasTwoArguments(function: Function) bool {
        return switch (function) {
            .rootn, .atan2, .hypot, .div, .pow, .log => true,
            else => false,
        };
    }

    /// Whether the result depends on the absolute, not the relative, error of an argument that is above 1.
    fn needsAbsolute(function: Function) bool {
        return switch (function) {
            .sin, .cos, .tan, .sinh, .cosh, .tanh, .exp, .pow => true,
            else => false,
        };
    }
};

/// The rounding modes of decimal.js.
const Rounding = enum(u8) { up, down, ceil, floor, half_up, half_down, half_even, half_ceil, half_floor };

/// Apart from OutOfMemory, these are written in place of a result.
const Error = error{
    InvalidNumber,
    /// The exponent of an argument, or of the result, is too large for MPFR. On Windows its exponents have 32 bits, so
    /// the limit is about 1e+323228496.
    OutOfExponentRange,
    /// More than `max_bits` would be needed.
    TooManyBits,
    /// MPFR is known to give the wrong result.
    WrongInMpfr,
    OutOfMemory,
};

/// The digits of a result up to and including the one after the rounding position.
const Truncated = struct {
    negative: bool,
    digits: []u8,
    /// The exponent of the first digit.
    exponent: i64,
    /// Whether there are any more non-zero digits.
    inexact: bool,
};

const Result = union(enum) {
    nan,
    infinity: struct { negative: bool },
    zero: struct { negative: bool },
    finite: Truncated,
};

/// The bounds on a value, which are equal if it is exact.
const Interval = struct {
    lo: c.mpfr_t,
    hi: c.mpfr_t,

    fn init(self: *Interval) void {
        c.mpfr_init(&self.lo);
        c.mpfr_init(&self.hi);
        c.mpfr_set_zero(&self.lo, 1);
        c.mpfr_set_zero(&self.hi, 1);
    }

    fn deinit(self: *Interval) void {
        c.mpfr_clear(&self.lo);
        c.mpfr_clear(&self.hi);
    }

    fn setBits(self: *Interval, bits: c.mpfr_prec_t) void {
        c.mpfr_set_prec(&self.lo, bits);
        c.mpfr_set_prec(&self.hi, bits);
    }

    /// Sets the upper bound from a lower bound that has been rounded down.
    fn setHigh(self: *Interval, exact: bool) void {
        _ = c.mpfr_set(&self.hi, &self.lo, c.MPFR_RNDN);
        if (!exact) c.mpfr_nextabove(&self.hi);
    }

    fn parse(self: *Interval, text: [:0]const u8) Error!void {
        var end: [*c]u8 = undefined;
        const ternary = c.mpfr_strtofr(&self.lo, text, &end, 10, c.MPFR_RNDD);
        if (text.len == 0 or end[0] != 0) return error.InvalidNumber;
        self.setHigh(ternary == 0);
    }

    fn isExact(self: *Interval) bool {
        return c.mpfr_equal_p(&self.lo, &self.hi) != 0;
    }

    /// The one or two points at which to calculate a function.
    fn points(self: *Interval) [2]?*c.mpfr_t {
        return .{ &self.lo, if (self.isExact()) null else &self.hi };
    }
};

/// The value `m` * 10^`e`, where `m` is an integer that is not a multiple of ten.
const Decimal = struct {
    m: c.mpz_t,
    e: i64,

    fn init(self: *Decimal) void {
        c.mpz_init(&self.m);
        self.e = 0;
    }

    fn deinit(self: *Decimal) void {
        c.mpz_clear(&self.m);
    }

    fn set(self: *Decimal, m: c_ulong, e: i64) void {
        c.mpz_set_ui(&self.m, m);
        self.e = e;
        self.normalize();
    }

    fn parse(self: *Decimal, text: []const u8) Error!void {
        const buffer = try gpa.alloc(u8, text.len + 1);
        defer gpa.free(buffer);

        const end = std.mem.findScalar(u8, text, 'e') orelse text.len;
        self.e = if (end == text.len) 0 else std.fmt.parseInt(i64, text[end + 1 ..], 10) catch
            return error.InvalidNumber;

        var len: usize = 0;
        var after_point = false;
        for (text[0..end]) |char| {
            if (char == '.') {
                after_point = true;
                continue;
            }
            if (after_point) self.e -= 1;
            buffer[len] = char;
            len += 1;
        }
        buffer[len] = 0;
        if (c.mpz_set_str(&self.m, buffer.ptr, 10) != 0) return error.InvalidNumber;
        self.normalize();
    }

    fn normalize(self: *Decimal) void {
        if (self.isMagnitude(0)) return;
        while (c.mpz_divisible_ui_p(&self.m, 10) != 0) {
            c.mpz_divexact_ui(&self.m, &self.m, 10);
            self.e += 1;
        }
    }

    fn isMagnitude(self: *Decimal, m: c_ulong) bool {
        return c.mpz_cmpabs_ui(&self.m, m) == 0;
    }

    fn sizeInBase(self: *Decimal, base: c_int) usize {
        return c.mpz_sizeinbase(&self.m, base);
    }
};

/// Checks whether a result is exactly a value that is within the bounds found for it.
///
/// This is only possible for the algebraic functions and, because their results may be integers or fractions, the
/// logarithms to a base. The other functions never have a rational result for a rational argument, apart from
/// those such as exp(0) = 1 for which MPFR's result is exact.
const Checker = struct {
    x: Decimal,
    y: Decimal,
    /// The result.
    r: Decimal,
    temp: Decimal,
    /// The fraction m/n, in its lowest terms with n > 0.
    m: c.mpz_t,
    n: c.mpz_t,
    a: c.mpz_t,
    b: c.mpz_t,

    fn init(self: *Checker) void {
        inline for (.{ &self.x, &self.y, &self.r, &self.temp }) |decimal| decimal.init();
        inline for (.{ &self.m, &self.n, &self.a, &self.b }) |integer| c.mpz_init(integer);
    }

    fn deinit(self: *Checker) void {
        inline for (.{ &self.x, &self.y, &self.r, &self.temp }) |decimal| decimal.deinit();
        inline for (.{ &self.m, &self.n, &self.a, &self.b }) |integer| c.mpz_clear(integer);
    }

    fn check(self: *Checker, function: Function, arguments: [2][:0]const u8, result: Truncated) Error!bool {
        switch (function) {
            .sqrt, .cbrt, .rootn, .pow, .log10, .log2, .log, .div, .hypot => {},
            else => return false,
        }

        const text = try std.fmt.allocPrint(gpa, "{s}{s}e{d}", .{
            if (result.negative) "-" else "",
            result.digits,
            result.exponent - @as(i64, @intCast(result.digits.len - 1)),
        });
        defer gpa.free(text);

        const x = &self.x;
        const y = &self.y;
        const r = &self.r;
        try r.parse(text);
        try x.parse(arguments[0]);
        if (function.hasTwoArguments()) try y.parse(arguments[1]);

        switch (function) {
            .sqrt => {
                self.setFraction(1, 2);
                return self.isPower(x, r);
            },
            .cbrt => {
                self.setFraction(1, 3);
                return self.isPower(x, r);
            },
            .rootn => {
                // The degree is y.
                if (!self.setFractionTo(y)) return false;
                c.mpz_swap(&self.m, &self.n);
                return self.isPower(x, r);
            },
            .pow => return self.setFractionTo(y) and self.isPower(x, r),
            .log10, .log2, .log => {
                // The base to the power of the result is x.
                if (function == .log10) y.set(10, 0);
                if (function == .log2) y.set(2, 0);
                return self.setFractionTo(r) and self.isPower(y, x);
            },
            .div => {
                const product = &self.temp;
                c.mpz_mul(&product.m, &r.m, &y.m);
                product.e = r.e + y.e;
                product.normalize();
                return product.e == x.e and c.mpz_cmpabs(&product.m, &x.m) == 0;
            },
            .hypot => return self.isHypotenuse(x, y, r),
            else => unreachable,
        }
    }

    fn setFraction(self: *Checker, m: c_ulong, n: c_ulong) void {
        c.mpz_set_ui(&self.m, m);
        c.mpz_set_ui(&self.n, n);
    }

    /// Sets the fraction to `value`. Returns false if m or n would be at least 2^64, as then no result with a
    /// practical number of digits could be exact. See `isPower`.
    fn setFractionTo(self: *Checker, value: *Decimal) bool {
        if (@abs(value.e) > 64) return false;
        c.mpz_ui_pow_ui(&self.n, 10, @intCast(@abs(value.e)));
        if (value.e >= 0) {
            c.mpz_mul(&self.m, &value.m, &self.n);
            c.mpz_set_ui(&self.n, 1);
        } else {
            c.mpz_gcd(&self.a, &value.m, &self.n);
            c.mpz_divexact(&self.m, &value.m, &self.a);
            c.mpz_divexact(&self.n, &self.n, &self.a);
        }
        return true;
    }

    /// Returns whether |x|^(m/n) = |r|, where x is not 1 or -1.
    ///
    /// That is, x^m = r^n. As neither x.m nor r.m is a multiple of ten, nor are their powers. So if m > 0, the
    /// powers of x.m and r.m must be equal and so must the powers of ten, and if m < 0 the product of the powers of
    /// x.m and r.m must be a power of ten.
    fn isPower(self: *Checker, x: *Decimal, r: *Decimal) bool {
        const a = &self.a;
        const b = &self.b;

        // Set a to the difference between the exponents of the powers of ten, x.e * m - r.e * n.
        c.mpz_mul_si(a, &self.m, std.math.cast(c_long, x.e) orelse return false);
        c.mpz_mul_si(b, &self.n, std.math.cast(c_long, r.e) orelse return false);
        c.mpz_sub(a, a, b);
        const same_exponent = c.mpz_cmpabs_ui(a, 0) == 0;

        // If either is a power of ten then so is the other.
        if (x.isMagnitude(1) or r.isMagnitude(1)) return x.isMagnitude(1) and r.isMagnitude(1) and same_exponent;

        // As m and n have no common factor, x.m is the nth power of an integer above 1, and r.m the |m|th power.
        if (c.mpz_cmpabs_ui(&self.n, @intCast(x.sizeInBase(2))) > 0) return false;
        if (c.mpz_cmpabs_ui(&self.m, @intCast(r.sizeInBase(2))) > 0) return false;

        const m_is_positive = c.__gmpz_cmp_ui(&self.m, 0) > 0;
        const exponent = if (c.mpz_fits_slong_p(a) != 0) c.mpz_get_si(a) else return false;
        c.mpz_pow_ui(a, &x.m, c.mpz_get_ui(&self.m));
        c.mpz_pow_ui(b, &r.m, c.mpz_get_ui(&self.n));
        if (m_is_positive) return same_exponent and c.mpz_cmpabs(a, b) == 0;

        c.mpz_mul(a, a, b);
        if (exponent < 0 or exponent > c.mpz_sizeinbase(a, 10)) return false;
        c.mpz_ui_pow_ui(b, 10, @intCast(exponent));
        return c.mpz_cmpabs(a, b) == 0;
    }

    /// Returns whether x^2 + y^2 = r^2.
    fn isHypotenuse(self: *Checker, x: *Decimal, y: *Decimal, r: *Decimal) bool {
        const a = &self.a;
        const b = &self.b;
        const least = @min(x.e, y.e, r.e);

        // If the exponents differ by more than this then r would need more digits than it has.
        const limit = x.sizeInBase(10) + y.sizeInBase(10) + r.sizeInBase(10) + 2;

        // Set b to r^2 - x^2 - y^2.
        c.mpz_set_ui(b, 0);
        for ([_]*Decimal{ x, y, r }) |value| {
            const shift: u64 = @intCast(value.e - least);
            if (shift > limit) return false;
            c.mpz_ui_pow_ui(a, 10, @intCast(shift));
            c.mpz_mul(a, a, &value.m);
            c.mpz_mul(a, a, a);
            if (value == r) c.mpz_sub(b, a, b) else c.mpz_add(b, b, a);
        }
        return c.mpz_cmpabs_ui(b, 0) == 0;
    }
};

const Evaluator = struct {
    function: Function,
    x: Interval,
    y: Interval,
    result: Interval,
    temp: Interval,
    checker: Checker,
    /// Space for the digits of the two bounds.
    buffers: [2][]u8,

    fn init(self: *Evaluator, function: Function, max_precision: usize) Error!void {
        const size = max_precision + 8;
        const buffer = try gpa.alloc(u8, 2 * size);
        self.buffers = .{ buffer[0..size], buffer[size..] };
        self.function = function;
        inline for (.{ &self.x, &self.y, &self.result, &self.temp, &self.checker }) |field| field.init();
    }

    fn deinit(self: *Evaluator) void {
        inline for (.{ &self.x, &self.y, &self.result, &self.temp, &self.checker }) |field| field.deinit();
        gpa.free(self.buffers[0].ptr[0 .. 2 * self.buffers[0].len]);
    }

    /// Calculates the first `precision` + 1 digits of the function's result.
    fn evaluate(self: *Evaluator, arguments: [2][:0]const u8, precision: usize) Error!Result {
        const count = precision + 1;
        const lo = &self.result.lo;
        const hi = &self.result.hi;

        var bits: c.mpfr_prec_t = @intCast((count + guard_digits) * 10 / 3 + 32);
        while (bits <= max_bits) : (bits *= 2) {
            c.mpfr_clear_flags();
            try self.setArguments(arguments, bits);
            self.result.setBits(bits);
            self.temp.setBits(bits);
            const status = self.findBounds();
            if (c.mpfr_overflow_p() != 0 or c.mpfr_underflow_p() != 0) return error.OutOfExponentRange;
            switch (status) {
                .nan => return .nan,
                .unknown => continue,
                .found => {},
            }

            const exact = self.result.isExact();
            const negative = c.mpfr_signbit(lo) != 0;
            if (exact and c.mpfr_inf_p(lo) != 0) return .{ .infinity = .{ .negative = negative } };
            if (exact and c.mpfr_zero_p(lo) != 0) return .{ .zero = .{ .negative = negative } };
            if (c.mpfr_inf_p(lo) != 0 or c.mpfr_inf_p(hi) != 0) return error.OutOfExponentRange;
            if (c.mpfr_sgn(lo) != c.mpfr_sgn(hi)) continue;

            // From here on use the absolute value of the result.
            if (negative) c.mpfr_swap(lo, hi);
            _ = c.mpfr_abs(lo, lo, c.MPFR_RNDN);
            _ = c.mpfr_abs(hi, hi, c.MPFR_RNDN);

            const low = getDigits(self.buffers[0], lo, count, c.MPFR_RNDZ);
            const high = getDigits(self.buffers[1], hi, count, c.MPFR_RNDZ);
            const same = low.exponent == high.exponent and std.mem.eql(u8, low.digits, high.digits);
            var value: Truncated = .{
                .negative = negative,
                .digits = if (same) low.digits else high.digits,
                .exponent = high.exponent,
                .inexact = false,
            };

            // If the lower bound has a non-zero digit after these then so does the result.
            if (same) {
                const up = getDigits(self.buffers[1], lo, count, c.MPFR_RNDA);
                value.inexact = !std.mem.eql(u8, low.digits, up.digits);
                if (value.inexact) return .{ .finite = value };
            }

            // If the result has no more digits than these then it is this, the only such value within the bounds.
            if (exact or try self.checker.check(self.function, arguments, value)) return .{ .finite = value };
        }
        return error.TooManyBits;
    }

    /// Sets the bounds on the arguments, using enough bits for them to have little effect on those of the result.
    fn setArguments(self: *Evaluator, arguments: [2][:0]const u8, bits: c.mpfr_prec_t) Error!void {
        const values = [_]*Interval{ &self.x, &self.y };
        const used = values[0..if (self.function.hasTwoArguments()) 2 else 1];
        var extra: c.mpfr_prec_t = 0;

        for (used, arguments[0..used.len]) |value, text| {
            // At least enough bits for an integer without an exponent to be exact.
            value.setBits(bits + 4 * @as(c.mpfr_prec_t, @intCast(text.len)));
            try value.parse(text);
            if (self.function.needsAbsolute() and c.mpfr_regular_p(&value.lo) != 0) {
                extra += @max(0, c.mpfr_get_exp(&value.lo));
            }
        }
        if (c.mpfr_overflow_p() != 0 or c.mpfr_underflow_p() != 0) return error.OutOfExponentRange;
        if (extra > max_bits) return error.TooManyBits;

        // In MPFR 4.2.2, mpfr_asinh gives ln(x) instead of ln(2x) if x^2 is too large for it.
        if (self.function == .asinh and c.mpfr_regular_p(&self.x.lo) != 0 and
            c.mpfr_get_exp(&self.x.lo) > @divTrunc(c.mpfr_get_emax(), 2)) return error.WrongInMpfr;

        if (extra > 0) for (used, arguments[0..used.len]) |value, text| {
            value.setBits(c.mpfr_get_prec(&value.lo) + extra);
            try value.parse(text);
        };

        // log(x, y) = ln(x) / ln(y)
        if (self.function == .log) for (used) |value| {
            _ = c.mpfr_log(&value.lo, &value.lo, c.MPFR_RNDD);
            _ = c.mpfr_log(&value.hi, &value.hi, c.MPFR_RNDU);
        };
    }

    /// Finds the bounds on the result from the bounds on the arguments.
    ///
    /// A function that is monotonic in each argument has its least and greatest values at the points used here. The
    /// arguments never have bounds of opposite signs, so these functions all are, except for sin, cos and tan:
    ///
    ///  - If there's an extremum of sin or cos between the bounds then the values found are so close to 1 or -1 that
    ///    all of their digits are nines, as are those of the result, which is even closer.
    ///  - If there's a pole of tan between the bounds then the values found have opposite signs, so aren't used.
    ///
    fn findBounds(self: *Evaluator) enum { found, nan, unknown } {
        const result = &self.result;
        const temp = &self.temp;
        var numbers: usize = 0;
        var nans: usize = 0;

        // Only if the base of a logarithm is too close to 1 for the number of bits.
        if (self.function == .log and c.mpfr_sgn(&self.y.lo) != c.mpfr_sgn(&self.y.hi)) return .unknown;

        for (self.x.points()) |px| for (self.y.points()) |py| {
            const x = px orelse continue;
            const y = py orelse continue;
            temp.setHigh(self.call(&temp.lo, x, y) == 0);
            if (c.mpfr_nan_p(&temp.lo) != 0) {
                nans += 1;
                continue;
            }
            if (numbers == 0 or c.mpfr_less_p(&temp.lo, &result.lo) != 0) c.mpfr_swap(&temp.lo, &result.lo);
            if (numbers == 0 or c.mpfr_greater_p(&temp.hi, &result.hi) != 0) c.mpfr_swap(&temp.hi, &result.hi);
            numbers += 1;
        };
        return if (nans == 0) .found else if (numbers == 0) .nan else .unknown;
    }

    /// Sets `r` to the function's value rounded down, and returns zero if it is exact.
    fn call(self: *Evaluator, r: *c.mpfr_t, x: *c.mpfr_t, y: *c.mpfr_t) c_int {
        const down = c.MPFR_RNDD;
        return switch (self.function) {
            .sin => c.mpfr_sin(r, x, down),
            .cos => c.mpfr_cos(r, x, down),
            .tan => c.mpfr_tan(r, x, down),
            .asin => c.mpfr_asin(r, x, down),
            .acos => c.mpfr_acos(r, x, down),
            .atan => c.mpfr_atan(r, x, down),
            .sinh => c.mpfr_sinh(r, x, down),
            .cosh => c.mpfr_cosh(r, x, down),
            .tanh => c.mpfr_tanh(r, x, down),
            .asinh => c.mpfr_asinh(r, x, down),
            .acosh => c.mpfr_acosh(r, x, down),
            .atanh => c.mpfr_atanh(r, x, down),
            .exp => c.mpfr_exp(r, x, down),
            .ln => c.mpfr_log(r, x, down),
            .log10 => c.mpfr_log10(r, x, down),
            .log2 => c.mpfr_log2(r, x, down),
            .sqrt => c.mpfr_sqrt(r, x, down),
            .cbrt => c.mpfr_cbrt(r, x, down),
            .rootn => c.mpfr_rootn_ui(r, x, c.mpfr_get_ui(y, down), down),
            .atan2 => c.mpfr_atan2(r, x, y, down),
            .hypot => c.mpfr_hypot(r, x, y, down),
            .pow => c.mpfr_pow(r, x, y, down),
            .div, .log => c.mpfr_div(r, x, y, down),
        };
    }
};

/// Returns the first `count` digits of the positive value `x`, and the exponent of the first of them.
fn getDigits(buffer: []u8, x: *c.mpfr_t, count: usize, rounding: c.mpfr_rnd_t) struct { digits: []u8, exponent: i64 } {
    var exponent: c.mpfr_exp_t = undefined;
    _ = c.mpfr_get_str(buffer.ptr, &exponent, 10, count, x, rounding);
    return .{ .digits = buffer[0..count], .exponent = exponent - 1 };
}

/// Returns whether to round away from zero.
fn roundsUp(value: Truncated, rounding: Rounding) bool {
    const last = value.digits[value.digits.len - 1];
    const previous = value.digits[value.digits.len - 2];
    const is_zero = last == '0' and !value.inexact;
    const is_half = last == '5' and !value.inexact;
    return switch (rounding) {
        .up => !is_zero,
        .down => false,
        .ceil => !is_zero and !value.negative,
        .floor => !is_zero and value.negative,
        .half_up => last >= '5',
        .half_down => last >= '5' and !is_half,
        .half_even => if (is_half) previous % 2 == 1 else last >= '5',
        .half_ceil => if (is_half) !value.negative else last >= '5',
        .half_floor => if (is_half) value.negative else last >= '5',
    };
}

/// Rounds away the last digit of `value`, and writes it as `toExponential()` of decimal.js would.
fn writeRounded(writer: *std.Io.Writer, value: Truncated, rounding: Rounding) std.Io.Writer.Error!void {
    const digits = value.digits;
    var len = digits.len - 1;
    var exponent = value.exponent;

    if (roundsUp(value, rounding)) {
        while (len > 0 and digits[len - 1] == '9') len -= 1;
        if (len == 0) {
            digits[0] = '0';
            len = 1;
            exponent += 1;
        }
        digits[len - 1] += 1;
    }

    if (value.negative) try writer.writeByte('-');

    // This is only possible where the exponents of MPFR have 64 bits, so not on Windows.
    if (exponent > max_exponent) return writer.writeAll("Infinity");
    if (exponent < -max_exponent) return writer.writeAll("0e+0");

    const trimmed = std.mem.trimEnd(u8, digits[0..len], "0");
    try writer.writeByte(trimmed[0]);
    if (trimmed.len > 1) try writer.print(".{s}", .{trimmed[1..]});
    try writer.print("e{c}{d}", .{ @as(u8, if (exponent < 0) '-' else '+'), @abs(exponent) });
}

fn runBatch(
    function: Function,
    arguments: [*:0]const u8,
    precisions: []const u32,
    roundings: []const u8,
    writer: *std.Io.Writer,
) !void {
    var evaluator: Evaluator = undefined;
    try evaluator.init(function, std.mem.max(u32, precisions));
    defer evaluator.deinit();
    defer c.mpfr_free_cache();

    // The default exponent range is smaller than this on systems other than Windows.
    _ = c.mpfr_set_emin(c.mpfr_get_emin_min());
    _ = c.mpfr_set_emax(c.mpfr_get_emax_max());

    var rest = arguments;
    for (precisions, roundings) |precision, rounding| {
        var texts: [2][:0]const u8 = .{ "", "" };
        for (texts[0..if (function.hasTwoArguments()) 2 else 1]) |*text| {
            text.* = std.mem.span(rest);
            rest += text.len + 1;
        }
        if (evaluator.evaluate(texts, precision)) |result| switch (result) {
            .nan => try writer.writeAll("NaN"),
            .infinity => |value| try writer.writeAll(if (value.negative) "-Infinity" else "Infinity"),
            .zero => |value| try writer.writeAll(if (value.negative) "-0e+0" else "0e+0"),
            .finite => |value| try writeRounded(writer, value, @fromBackingInt(@intCast(rounding))),
        } else |err| switch (err) {
            error.OutOfMemory => return err,
            else => try writer.print("{s}", .{@errorName(err)}),
        }
        try writer.writeByte('\n');
    }
}

/// Calculates correctly rounded results of the function called `name`, for `count` sets of arguments.
///
/// `arguments` has the one or two arguments for each result, as decimal strings that each end with a NUL.
/// `precisions` and `roundings` have the significant digits, and the decimal.js rounding mode, for each result.
///
/// Writes each result to `output`, in the format of `toExponential()` and followed by a line feed. If a result
/// can't be found then the name of the error is written instead. Returns the number of bytes written, or -1 if the
/// function is unknown, there are no arguments, `output_size` is too small or there isn't enough memory.
export fn mpfr_batch(
    name: [*:0]const u8,
    count: u32,
    arguments: [*:0]const u8,
    precisions: [*]const u32,
    roundings: [*]const u8,
    output: [*]u8,
    output_size: u32,
) i32 {
    const function = std.meta.stringToEnum(Function, std.mem.span(name)) orelse return -1;
    if (count == 0) return -1;
    var writer: std.Io.Writer = .fixed(output[0..output_size]);
    runBatch(function, arguments, precisions[0..count], roundings[0..count], &writer) catch return -1;
    return @intCast(writer.buffered().len);
}
