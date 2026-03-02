import type { ConsolaInstance } from "consola";

import type { GitHubBranchClient } from "../github/client";
import { createDeploymentBranch } from "./merge-branches";
import type { CliOptions } from "./types";

type MockedClient = {
  [K in keyof GitHubBranchClient]: GitHubBranchClient[K] extends (...args: infer A) => infer R
    ? ReturnType<typeof vi.fn<(...args: A) => R>>
    : GitHubBranchClient[K];
};

function createMockClient(): MockedClient & GitHubBranchClient {
  return {
    getBranchSha: vi.fn(),
    updateBranchSha: vi.fn(),
    deleteBranch: vi.fn(),
    createBranch: vi.fn(),
    mergeBranch: vi.fn(),
  } as unknown as MockedClient & GitHubBranchClient;
}

const silentLogger = {
  info: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
} as unknown as ConsolaInstance;

const baseOptions: CliOptions = {
  owner: "acme",
  repo: "app",
  base: "master",
  target: "deploy",
  mergeTarget: "auto-merge/deploy",
  branches: ["feat/a", "feat/b"],
};

describe("createDeploymentBranch", () => {
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    client = createMockClient();
    vi.clearAllMocks();
  });

  it("creates branch when merge target does not exist, merges, creates target, cleans up", async () => {
    /* getBranchSha call sequence:
		   1. base (master) -> "base-sha"
		   2. mergeTarget (auto-merge/deploy) -> 404 (does not exist)
		   3. feat/a (validation) -> "a-sha"
		   4. feat/b (validation) -> "b-sha"
		   5. after-create recordMergeTargetSha -> "base-sha"
		   6. after-merge:feat/a recordMergeTargetSha -> "merge-a-sha"
		   7. after-merge:feat/b recordMergeTargetSha -> "merge-b-sha"
		   8. final mergeTarget sha -> "merge-b-sha"
		   9. target (deploy) -> 404 (does not exist)
		*/
    client.getBranchSha
      .mockResolvedValueOnce("base-sha") // base
      .mockRejectedValueOnce({ status: 404 }) // mergeTarget doesn't exist
      .mockResolvedValueOnce("a-sha") // validate feat/a
      .mockResolvedValueOnce("b-sha") // validate feat/b
      .mockResolvedValueOnce("base-sha") // recordMergeTargetSha after-create
      .mockResolvedValueOnce("merge-a-sha") // recordMergeTargetSha after-merge:feat/a
      .mockResolvedValueOnce("merge-b-sha") // recordMergeTargetSha after-merge:feat/b
      .mockResolvedValueOnce("merge-b-sha") // final mergeTarget sha
      .mockRejectedValueOnce({ status: 404 }); // target doesn't exist

    client.createBranch.mockResolvedValue(undefined);
    client.mergeBranch.mockResolvedValue({ status: 201, sha: "merged-sha" });
    client.deleteBranch.mockResolvedValue(undefined);

    await createDeploymentBranch(client, baseOptions, silentLogger);

    expect(client.createBranch).toHaveBeenCalledWith("auto-merge/deploy", "base-sha");
    expect(client.mergeBranch).toHaveBeenCalledTimes(2);
    expect(client.createBranch).toHaveBeenCalledWith("deploy", "merge-b-sha");
    expect(client.deleteBranch).toHaveBeenCalledWith("auto-merge/deploy");
  });

  it("resets merge target via force update when it already exists", async () => {
    client.getBranchSha
      .mockResolvedValueOnce("base-sha") // base
      .mockResolvedValueOnce("old-sha") // mergeTarget exists
      .mockResolvedValueOnce("a-sha") // validate feat/a
      .mockResolvedValueOnce("b-sha") // validate feat/b
      .mockResolvedValueOnce("base-sha") // recordMergeTargetSha after-force-update
      .mockResolvedValueOnce("merge-a-sha") // after-merge:feat/a
      .mockResolvedValueOnce("merge-b-sha") // after-merge:feat/b
      .mockResolvedValueOnce("merge-b-sha") // final mergeTarget sha
      .mockRejectedValueOnce({ status: 404 }); // target doesn't exist

    client.updateBranchSha.mockResolvedValue(undefined);
    client.createBranch.mockResolvedValue(undefined);
    client.mergeBranch.mockResolvedValue({ status: 201, sha: "merged-sha" });
    client.deleteBranch.mockResolvedValue(undefined);

    await createDeploymentBranch(client, baseOptions, silentLogger);

    expect(client.updateBranchSha).toHaveBeenCalledWith("auto-merge/deploy", "base-sha");
    expect(client.createBranch).not.toHaveBeenCalledWith("auto-merge/deploy", expect.anything());
  });

  it("updates target via force update when target already exists", async () => {
    client.getBranchSha
      .mockResolvedValueOnce("base-sha") // base
      .mockRejectedValueOnce({ status: 404 }) // mergeTarget doesn't exist
      .mockResolvedValueOnce("a-sha") // validate feat/a
      .mockResolvedValueOnce("b-sha") // validate feat/b
      .mockResolvedValueOnce("base-sha") // recordMergeTargetSha after-create
      .mockResolvedValueOnce("merge-a-sha") // after-merge:feat/a
      .mockResolvedValueOnce("merge-b-sha") // after-merge:feat/b
      .mockResolvedValueOnce("merge-b-sha") // final mergeTarget sha
      .mockResolvedValueOnce("existing-target-sha"); // target exists

    client.createBranch.mockResolvedValue(undefined);
    client.updateBranchSha.mockResolvedValue(undefined);
    client.mergeBranch.mockResolvedValue({ status: 201, sha: "merged-sha" });
    client.deleteBranch.mockResolvedValue(undefined);

    await createDeploymentBranch(client, baseOptions, silentLogger);

    expect(client.updateBranchSha).toHaveBeenCalledWith("deploy", "merge-b-sha");
  });

  it("throws on merge conflict (409)", async () => {
    client.getBranchSha
      .mockResolvedValueOnce("base-sha") // base
      .mockRejectedValueOnce({ status: 404 }) // mergeTarget doesn't exist
      .mockResolvedValueOnce("a-sha") // validate feat/a
      .mockResolvedValueOnce("b-sha") // validate feat/b
      .mockResolvedValueOnce("base-sha"); // recordMergeTargetSha after-create

    client.createBranch.mockResolvedValue(undefined);
    client.mergeBranch.mockRejectedValue({ status: 409 });

    await expect(createDeploymentBranch(client, baseOptions, silentLogger)).rejects.toThrow(
      "Merge conflict",
    );
  });

  it("throws when branch not found (404) during merge", async () => {
    client.getBranchSha
      .mockResolvedValueOnce("base-sha") // base
      .mockRejectedValueOnce({ status: 404 }) // mergeTarget doesn't exist
      .mockResolvedValueOnce("a-sha") // validate feat/a
      .mockResolvedValueOnce("b-sha") // validate feat/b
      .mockResolvedValueOnce("base-sha"); // recordMergeTargetSha after-create

    client.createBranch.mockResolvedValue(undefined);
    client.mergeBranch.mockRejectedValue({ status: 404 });

    await expect(createDeploymentBranch(client, baseOptions, silentLogger)).rejects.toThrow(
      "not found",
    );
  });

  it("validates source branches before any mutation", async () => {
    client.getBranchSha
      .mockResolvedValueOnce("base-sha") // base
      .mockRejectedValueOnce({ status: 404 }) // mergeTarget doesn't exist
      .mockRejectedValueOnce(new Error("branch not found")); // validate feat/a fails

    await expect(createDeploymentBranch(client, baseOptions, silentLogger)).rejects.toThrow(
      "branch not found",
    );

    expect(client.createBranch).not.toHaveBeenCalled();
    expect(client.updateBranchSha).not.toHaveBeenCalled();
    expect(client.mergeBranch).not.toHaveBeenCalled();
  });
});
