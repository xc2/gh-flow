import * as childProcess from "node:child_process";

import { resolveGithubToken } from "./resolve-token";

vi.mock("node:child_process");

const mockedExecFileSync = vi.mocked(childProcess.execFileSync);

beforeEach(() => {
  delete process.env.GITHUB_TOKEN;
  delete process.env.GH_TOKEN;
  mockedExecFileSync.mockReset();
});

describe("resolveGithubToken", () => {
  it("returns GITHUB_TOKEN when set", () => {
    process.env.GITHUB_TOKEN = "tok-github";
    process.env.GH_TOKEN = "tok-gh";

    expect(resolveGithubToken()).toBe("tok-github");
    expect(mockedExecFileSync).not.toHaveBeenCalled();
  });

  it("returns GH_TOKEN when GITHUB_TOKEN is unset", () => {
    process.env.GH_TOKEN = "tok-gh";

    expect(resolveGithubToken()).toBe("tok-gh");
    expect(mockedExecFileSync).not.toHaveBeenCalled();
  });

  it("falls back to gh auth token subprocess", () => {
    mockedExecFileSync.mockReturnValue("tok-cli\n");

    expect(resolveGithubToken()).toBe("tok-cli");
    expect(mockedExecFileSync).toHaveBeenCalledWith("gh", ["auth", "token"], expect.any(Object));
  });

  it("throws when no token source is available", () => {
    mockedExecFileSync.mockImplementation(() => {
      throw new Error("command not found");
    });

    expect(() => resolveGithubToken()).toThrow("Missing GitHub token");
  });

  it("throws when gh auth token returns empty string", () => {
    mockedExecFileSync.mockReturnValue("  \n");

    expect(() => resolveGithubToken()).toThrow("Missing GitHub token");
  });
});
