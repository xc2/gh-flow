import { Octokit } from "@octokit/core";

/**
 * A thin wrapper around Octokit that provides branch-level Git ref operations
 * scoped to a single GitHub repository.
 */
export class GitHubBranchClient {
  private readonly octokit: Octokit;
  private readonly owner: string;
  private readonly repo: string;

  constructor(token: string, owner: string, repo: string) {
    this.octokit = new Octokit({ auth: token });
    this.owner = owner;
    this.repo = repo;
  }

  /** Retrieve the current SHA of a branch. */
  async getBranchSha(branch: string): Promise<string> {
    const response = await this.octokit.request("GET /repos/{owner}/{repo}/git/ref/{ref}", {
      owner: this.owner,
      repo: this.repo,
      ref: `heads/${branch}`,
    });
    return response.data.object.sha;
  }

  /** Force-update a branch to point to the given SHA. */
  async updateBranchSha(branch: string, sha: string): Promise<void> {
    await this.octokit.request("PATCH /repos/{owner}/{repo}/git/refs/{ref}", {
      owner: this.owner,
      repo: this.repo,
      ref: `heads/${branch}`,
      sha,
      force: true,
    });
  }

  /** Delete a branch by its ref. */
  async deleteBranch(branch: string): Promise<void> {
    await this.octokit.request("DELETE /repos/{owner}/{repo}/git/refs/{ref}", {
      owner: this.owner,
      repo: this.repo,
      ref: `heads/${branch}`,
    });
  }

  /** Create a new branch pointing at the given SHA. */
  async createBranch(branch: string, sha: string): Promise<void> {
    await this.octokit.request("POST /repos/{owner}/{repo}/git/refs", {
      owner: this.owner,
      repo: this.repo,
      ref: `refs/heads/${branch}`,
      sha,
    });
  }

  /**
   * Merge `head` into `base` using the GitHub Merges API.
   *
   * @returns The HTTP status code from the API (201 = merged, 204 = already up-to-date).
   */
  async mergeBranch(
    base: string,
    head: string,
    commitMessage: string,
  ): Promise<{ status: number; sha: string | null }> {
    const response = await this.octokit.request("POST /repos/{owner}/{repo}/merges", {
      owner: this.owner,
      repo: this.repo,
      base,
      head,
      commit_message: commitMessage,
    });

    return {
      status: response.status,
      sha: response.status === 201 ? (response.data as { sha: string }).sha : null,
    };
  }
}
