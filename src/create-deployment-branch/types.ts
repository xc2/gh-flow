/** Parsed CLI options for the create-deployment-branch script. */
export type CliOptions = {
  /** GitHub repository owner (user or organisation). */
  owner: string;
  /** GitHub repository name. */
  repo: string;
  /** Base branch from which the target is created (e.g. "master"). */
  base: string;
  /** Final deployment branch that will receive the merged result. */
  target: string;
  /** Temporary auto-merge branch used during the merge process. */
  mergeTarget: string;
  /** Ordered list of source branches to merge into the target. */
  branches: string[];
};

/** A snapshot of the auto-merge branch SHA captured at a specific step. */
export type ShaRecord = {
  /** Human-readable label describing the point in time (e.g. "after-merge:feat/x"). */
  step: string;
  /** Git commit SHA at this point. */
  sha: string;
};
