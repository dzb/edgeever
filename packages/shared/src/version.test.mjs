import { describe, expect, test } from "bun:test";
import { isClientAheadOfInstance, isVersionOutdated } from "./version";

describe("release version comparison", () => {
  test("compares semantic release components and ignores build metadata", () => {
    expect(isVersionOutdated("1.6.49+12", "1.6.50")).toBe(true);
    expect(isVersionOutdated("1.6.50+3", "1.6.50")).toBe(false);
    expect(isVersionOutdated("1.6.50-beta.2", "1.6.50-beta.10")).toBe(true);
    expect(isVersionOutdated("1.6.50-beta.10", "1.6.50")).toBe(true);
    expect(isVersionOutdated("1.6.50", "1.6.50-beta.10")).toBe(false);
  });

  test("treats the client as ahead only when it is newer than a known instance", () => {
    expect(isClientAheadOfInstance("1.66.0", "1.65.1")).toBe(true);
    expect(isClientAheadOfInstance("v1.66.0", "v1.65.1")).toBe(true);
    expect(isClientAheadOfInstance("1.65.1+4", "1.65.1")).toBe(false);
    expect(isClientAheadOfInstance("1.65.1", "1.65.1")).toBe(false);
    expect(isClientAheadOfInstance("1.64.0", "1.65.1")).toBe(false);
    expect(isClientAheadOfInstance("1.66.0", null)).toBe(false);
    expect(isClientAheadOfInstance("1.66.0", "")).toBe(false);
    expect(isClientAheadOfInstance("1.66.0", "local")).toBe(false);
    expect(isClientAheadOfInstance(null, "1.65.1")).toBe(false);
  });
});

test("uses ASCII ordering for case-sensitive prerelease names", () => {
  expect(isVersionOutdated("1.0.0-B", "1.0.0-a")).toBe(true);
});

test("compares long numeric version parts exactly", () => {
  expect(isVersionOutdated("1.0.0-9007199254740992", "1.0.0-9007199254740993")).toBe(true);
  expect(isVersionOutdated("1.0.9007199254740992", "1.0.9007199254740993")).toBe(true);
});

test("malformed versions do not trigger an available-update notification", () => {
  for (const invalid of ["01.0.0", "1.0.0-alpha..1", "1.0.0-01", "1.0.0+build."]) {
    expect(isVersionOutdated(invalid, "2.0.0")).toBe(false);
  }
});
