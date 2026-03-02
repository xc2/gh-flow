import { Octokit } from "@octokit/core";

import { GitHubBranchClient } from "./client";

vi.mock("@octokit/core");

const mockRequest = vi.fn();
vi.mocked(Octokit).mockImplementation(function () {
  return { request: mockRequest } as unknown as Octokit;
});

let client: GitHubBranchClient;

beforeEach(() => {
  mockRequest.mockReset();
  client = new GitHubBranchClient("tok", "owner", "repo");
});

describe("GitHubBranchClient", () => {
  describe("getBranchSha", () => {
    it("returns the SHA from the response", async () => {
      mockRequest.mockResolvedValue({ data: { object: { sha: "abc123" } } });

      const sha = await client.getBranchSha("main");

      expect(sha).toBe("abc123");
      expect(mockRequest).toHaveBeenCalledWith(
        "GET /repos/{owner}/{repo}/git/ref/{ref}",
        expect.objectContaining({ owner: "owner", repo: "repo", ref: "heads/main" }),
      );
    });
  });

  describe("updateBranchSha", () => {
    it("calls PATCH with force:true", async () => {
      mockRequest.mockResolvedValue({});

      await client.updateBranchSha("main", "abc123");

      expect(mockRequest).toHaveBeenCalledWith(
        "PATCH /repos/{owner}/{repo}/git/refs/{ref}",
        expect.objectContaining({
          ref: "heads/main",
          sha: "abc123",
          force: true,
        }),
      );
    });
  });

  describe("deleteBranch", () => {
    it("calls DELETE with the correct ref", async () => {
      mockRequest.mockResolvedValue({});

      await client.deleteBranch("feature");

      expect(mockRequest).toHaveBeenCalledWith(
        "DELETE /repos/{owner}/{repo}/git/refs/{ref}",
        expect.objectContaining({ ref: "heads/feature" }),
      );
    });
  });

  describe("createBranch", () => {
    it("calls POST with refs/heads/ prefix", async () => {
      mockRequest.mockResolvedValue({});

      await client.createBranch("feature", "abc123");

      expect(mockRequest).toHaveBeenCalledWith(
        "POST /repos/{owner}/{repo}/git/refs",
        expect.objectContaining({ ref: "refs/heads/feature", sha: "abc123" }),
      );
    });
  });

  describe("mergeBranch", () => {
    it("returns status 201 with SHA on successful merge", async () => {
      mockRequest.mockResolvedValue({ status: 201, data: { sha: "merged-sha" } });

      const result = await client.mergeBranch("base", "head", "msg");

      expect(result).toEqual({ status: 201, sha: "merged-sha" });
    });

    it("returns status 204 with null SHA when already up to date", async () => {
      mockRequest.mockResolvedValue({ status: 204, data: {} });

      const result = await client.mergeBranch("base", "head", "msg");

      expect(result).toEqual({ status: 204, sha: null });
    });
  });
});
