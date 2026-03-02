import { execFileSync } from "node:child_process";

/**
 * Resolve a GitHub personal access token from the environment or the `gh` CLI.
 *
 * Resolution order:
 * 1. `GITHUB_TOKEN` environment variable
 * 2. `GH_TOKEN` environment variable
 * 3. Output of `gh auth token`
 */
export function resolveGithubToken(): string {
  const envToken = (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "").trim();
  if (envToken) {
    return envToken;
  }

  try {
    const ghToken = execFileSync("gh", ["auth", "token"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (ghToken) {
      return ghToken;
    }
  } catch {
    // Fall through to a clear error message below.
  }

  throw new Error(
    "Missing GitHub token. Set GITHUB_TOKEN (or GH_TOKEN), or run `gh auth login` so `gh auth token` can be used.",
  );
}
