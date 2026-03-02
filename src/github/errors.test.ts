import { formatError, isGitHubHttpError } from "./errors";

describe("isGitHubHttpError", () => {
  it("returns true when the object has a matching status", () => {
    expect(isGitHubHttpError({ status: 404 }, 404)).toBe(true);
  });

  it("returns false when the status does not match", () => {
    expect(isGitHubHttpError({ status: 409 }, 404)).toBe(false);
  });

  it("returns false for null", () => {
    expect(isGitHubHttpError(null, 404)).toBe(false);
  });

  it("returns false for undefined", () => {
    expect(isGitHubHttpError(undefined, 404)).toBe(false);
  });

  it("returns false for a string", () => {
    expect(isGitHubHttpError("not found", 404)).toBe(false);
  });

  it("returns false for a number", () => {
    expect(isGitHubHttpError(404, 404)).toBe(false);
  });

  it("returns false for an object without a status property", () => {
    expect(isGitHubHttpError({ code: 404 }, 404)).toBe(false);
  });
});

describe("formatError", () => {
  it("extracts the message from an Error instance", () => {
    expect(formatError(new Error("boom"))).toBe("boom");
  });

  it("converts a plain string to itself", () => {
    expect(formatError("oops")).toBe("oops");
  });

  it("stringifies a number", () => {
    expect(formatError(42)).toBe("42");
  });

  it("stringifies null", () => {
    expect(formatError(null)).toBe("null");
  });

  it("stringifies undefined", () => {
    expect(formatError(undefined)).toBe("undefined");
  });

  it("stringifies a plain object", () => {
    expect(formatError({ key: "val" })).toBe("[object Object]");
  });
});
