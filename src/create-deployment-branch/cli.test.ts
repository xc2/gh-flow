import { parseArgs } from "./cli";

describe("parseArgs", () => {
  it("parses valid full arguments", () => {
    const result = parseArgs([
      "--target",
      "deploy",
      "--branches",
      "feat/a,feat/b",
      "--repo",
      "acme/app",
      "--base",
      "main",
    ]);

    expect(result).toEqual({
      owner: "acme",
      repo: "app",
      base: "main",
      target: "deploy",
      mergeTarget: "auto-merge/deploy",
      branches: ["feat/a", "feat/b"],
    });
  });

  it("defaults --base to master", () => {
    const result = parseArgs(["--target", "deploy", "--branches", "feat/a", "--repo", "acme/app"]);

    expect(result.base).toBe("master");
  });

  it("throws on missing --target", () => {
    expect(() => parseArgs(["--branches", "feat/a", "--repo", "acme/app"])).toThrow(
      "Missing target branch",
    );
  });

  it("throws on missing --branches", () => {
    expect(() => parseArgs(["--target", "deploy", "--repo", "acme/app"])).toThrow(
      "Missing source branches",
    );
  });

  it("throws on invalid --repo format", () => {
    expect(() =>
      parseArgs(["--target", "deploy", "--branches", "feat/a", "--repo", "invalid"]),
    ).toThrow("Missing or invalid repository");
  });

  it("throws on positional arguments", () => {
    expect(() =>
      parseArgs(["--target", "deploy", "--branches", "feat/a", "--repo", "acme/app", "extra"]),
    ).toThrow("Positional arguments are not supported");
  });

  it("strips auto-merge/ prefix from target for the real target", () => {
    const result = parseArgs([
      "--target",
      "auto-merge/deploy",
      "--branches",
      "feat/a",
      "--repo",
      "acme/app",
    ]);

    expect(result.target).toBe("deploy");
    expect(result.mergeTarget).toBe("auto-merge/deploy");
  });

  it("prepends auto-merge/ prefix when target has no prefix", () => {
    const result = parseArgs(["--target", "deploy", "--branches", "feat/a", "--repo", "acme/app"]);

    expect(result.target).toBe("deploy");
    expect(result.mergeTarget).toBe("auto-merge/deploy");
  });

  it("filters out -- from arguments", () => {
    const result = parseArgs([
      "--",
      "--target",
      "deploy",
      "--branches",
      "feat/a",
      "--repo",
      "acme/app",
    ]);

    expect(result.target).toBe("deploy");
  });
});
