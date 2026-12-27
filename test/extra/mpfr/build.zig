const std = @import("std");

/// Builds the library that mpfrTest.js uses. On Windows, prebuilt copies of MPFR and GMP are downloaded (see
/// build.zig.zon) and become part of the library. On other systems the installed MPFR and GMP are used.
pub fn build(b: *std.Build) void {
    const target = b.standardTargetOptions(.{});

    // This becomes the module `c`, through which shim.zig calls MPFR and GMP.
    const translate_c = b.addTranslateC(.{
        .root_source_file = b.addWriteFiles().add("c.h", "#include <mpfr.h>\n"),
        .target = target,
        .optimize = .safe,
    });

    const module = b.createModule(.{
        .root_source_file = b.path("shim.zig"),
        .target = target,
        .optimize = .safe,
        .strip = true,
        .link_libc = true,
    });

    for ([_][]const u8{ "mpfr", "gmp" }) |name| {
        if (target.result.os.tag == .windows) {
            // Null until it has been downloaded, after which this function is called again.
            const package = b.lazyDependency(name, .{}) orelse continue;
            translate_c.addIncludePath(package.path("ucrt64/include"));
            module.addObjectFile(package.path(b.fmt("ucrt64/lib/lib{s}.a", .{name})));
        } else {
            translate_c.linkSystemLibrary(name, .{});
            module.linkSystemLibrary(name, .{});
        }
    }
    module.addImport("c", translate_c.createModule());

    b.installArtifact(b.addLibrary(.{ .name = "shim", .linkage = .dynamic, .root_module = module }));
}
