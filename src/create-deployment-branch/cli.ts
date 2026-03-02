import { cac } from "cac";

import type { CliOptions } from "./types";

/** Raw option shape received from CLI argument parsing. */
interface RawOptions {
  /** Raw target branch string. */
  target?: string;
  /** Raw comma-separated branches string. */
  branches?: string;
  /** Raw owner/repo string. */
  repo?: string;
  /** Raw base branch string. */
  base?: string;
}

/**
 * Derive the concrete target branch and the temporary auto-merge branch from
 * user input. If the input already carries the `auto-merge/` prefix, the
 * prefix is stripped for the real target; otherwise the prefix is prepended for
 * the merge target.
 */
function resolveTargetBranches(targetBranch: string): { target: string; mergeTarget: string } {
  if (targetBranch.startsWith("auto-merge/")) {
    const target = targetBranch.slice("auto-merge/".length).trim();
    if (!target) {
      throw new Error("Invalid target branch. 'auto-merge/' must include a branch name.");
    }
    return {
      target,
      mergeTarget: targetBranch,
    };
  }

  return {
    target: targetBranch,
    mergeTarget: `auto-merge/${targetBranch}`,
  };
}

/**
 * Validate raw parsed CLI options and produce typed `CliOptions`.
 *
 * Throws when required options are missing or malformed.
 */
export function validateOptions(options: RawOptions): CliOptions {
  const targetInput = (options.target ?? "").trim();
  const branches = (options.branches ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const repository = (options.repo ?? "").trim();
  const repositoryMatch = repository.match(/^([^/\s]+)\/([^/\s]+)$/);

  if (!targetInput) {
    throw new Error("Missing target branch. See --help for usage.");
  }
  if (branches.length === 0) {
    throw new Error("Missing source branches. See --help for usage.");
  }
  if (!repositoryMatch) {
    throw new Error("Missing or invalid repository. Pass --repo [owner/repo].");
  }

  const [, owner, repo] = repositoryMatch;
  const { target, mergeTarget } = resolveTargetBranches(targetInput);

  return {
    owner,
    repo,
    base: (options.base ?? "master").trim() || "master",
    target,
    mergeTarget,
    branches,
  };
}

/**
 * Parse raw CLI arguments into validated `CliOptions`.
 *
 * Exits the process with help text when `--help` is passed.
 */
export function parseArgs(argv: string[]): CliOptions {
  const normalizedArgv = argv.filter((arg) => arg !== "--");
  const cli = cac("create-deployment-branch");

  cli.option("--target <name>", "Target branch name");
  cli.option("--branches <list>", "Comma-separated source branches, e.g. feat/a,feat/b");
  cli.option("--repo <owner/repo>", "GitHub repository, e.g. octo-org/octo-repo");
  cli.option("--base [name]", "Base branch to create target from", { default: "master" });
  cli.help();

  const parsed = cli.parse(["node", "create-deployment-branch", ...normalizedArgv]);
  const parsedOptions = parsed.options as RawOptions & { help?: boolean };

  if (parsedOptions.help) {
    process.exit(0);
  }

  const positional = parsed.args.map((item) => String(item).trim()).filter(Boolean);
  if (positional.length > 0) {
    throw new Error(
      "Positional arguments are not supported. Use --target, --branches, and --repo.",
    );
  }

  return validateOptions(parsedOptions);
}
