import { cac } from "cac";
import { createConsola } from "consola";

import { validateOptions } from "./create-deployment-branch/cli";
import { createDeploymentBranch } from "./create-deployment-branch/merge-branches";
import { GitHubBranchClient } from "./github/client";
import { formatError } from "./github/errors";
import { resolveGithubToken } from "./github/resolve-token";

/** Top-level logger shared across all subcommands. */
const logger = createConsola();

/** CLI entry point with subcommand routing. */
const cli = cac("gh-flow");

cli
  .command(
    "create-deployment-branch",
    "Merge multiple source branches into a deployment target branch",
  )
  .option("--target <name>", "Target branch name")
  .option("--branches <list>", "Comma-separated source branches, e.g. feat/a,feat/b")
  .option("--repo <owner/repo>", "GitHub repository, e.g. octo-org/octo-repo")
  .option("--base [name]", "Base branch to create target from", { default: "master" })
  .action(async (options: Record<string, string | undefined>) => {
    try {
      const validated = validateOptions(options);
      const token = resolveGithubToken();
      const client = new GitHubBranchClient(token, validated.owner, validated.repo);
      await createDeploymentBranch(client, validated, logger);
    } catch (error) {
      logger.error(`Error: ${formatError(error)}`);
      process.exit(1);
    }
  });

cli.help();
cli.parse();

if (!cli.matchedCommand) {
  cli.outputHelp();
  process.exit(1);
}
