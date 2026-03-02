import type { ConsolaInstance } from "consola";

import type { GitHubBranchClient } from "../github/client";
import { isGitHubHttpError } from "../github/errors";
import type { CliOptions, ShaRecord } from "./types";

/**
 * Create (or recreate) a deployment branch by sequentially merging a list of
 * source branches on top of a base branch, using a temporary auto-merge
 * branch as the working area.
 */
export async function createDeploymentBranch(
  client: GitHubBranchClient,
  options: CliOptions,
  logger: ConsolaInstance,
): Promise<void> {
  const shaRecords: ShaRecord[] = [];

  /** Snapshot the current auto-merge branch SHA and log it. */
  const recordMergeTargetSha = async (step: string): Promise<string> => {
    const sha = await client.getBranchSha(options.mergeTarget);
    shaRecords.push({ step, sha });
    logger.info(`[AUTO_MERGE_SHA] ${step}: ${sha}`);
    return sha;
  };

  /** Print the full SHA timeline collected during the run. */
  const printShaTimeline = (): void => {
    if (shaRecords.length === 0) {
      return;
    }
    logger.info("Auto-merge target SHA timeline:");
    for (const [index, item] of shaRecords.entries()) {
      logger.info(`  ${index + 1}. ${item.step}: ${item.sha}`);
    }
  };

  logger.info(`Repository: ${options.owner}/${options.repo}`);
  logger.info(`Base branch: ${options.base}`);
  logger.info(`Target branch: ${options.target}`);
  logger.info(`Auto-merge branch: ${options.mergeTarget}`);
  logger.info(`Merge order: ${options.branches.join(" -> ")}`);

  const baseSha = await client.getBranchSha(options.base);

  /* ----- Ensure auto-merge branch exists and points at base ----- */
  let mergeTargetExistedBeforeRun = false;
  try {
    const targetShaBeforeRun = await client.getBranchSha(options.mergeTarget);
    mergeTargetExistedBeforeRun = true;
    shaRecords.push({ step: "before-run(existing auto-merge target)", sha: targetShaBeforeRun });
    logger.info(`[AUTO_MERGE_SHA] before-run(existing auto-merge target): ${targetShaBeforeRun}`);
  } catch (error) {
    if (!isGitHubHttpError(error, 404)) {
      throw error;
    }
  }

  /* Verify that every source branch exists before mutating anything. */
  for (const branch of options.branches) {
    await client.getBranchSha(branch);
  }

  if (mergeTargetExistedBeforeRun) {
    await client.updateBranchSha(options.mergeTarget, baseSha);
    logger.info(
      `Auto-merge branch '${options.mergeTarget}' already exists. Reset it to '${options.base}' via force update.`,
    );
    await recordMergeTargetSha("after-force-update");
  } else {
    await client.createBranch(options.mergeTarget, baseSha);
    logger.info(`Created branch '${options.mergeTarget}' from '${options.base}'.`);
    await recordMergeTargetSha("after-create");
  }

  /* ----- Merge each source branch sequentially ----- */
  for (const branch of options.branches) {
    logger.info(`Merging '${branch}' into '${options.mergeTarget}'...`);
    try {
      const result = await client.mergeBranch(
        options.mergeTarget,
        branch,
        `Merge branch '${branch}' into '${options.mergeTarget}'`,
      );

      if (result.status === 201) {
        logger.success(`Merged '${branch}'. Commit: ${result.sha}`);
      } else if (result.status === 204) {
        logger.info(`'${branch}' is already up to date.`);
      } else {
        logger.info(`Merge '${branch}' completed. Status: ${result.status}`);
      }
    } catch (error) {
      if (isGitHubHttpError(error, 409)) {
        throw new Error(`Merge conflict when merging '${branch}' into '${options.mergeTarget}'.`, {
          cause: error,
        });
      }
      if (isGitHubHttpError(error, 404)) {
        throw new Error(`Branch '${branch}' not found while merging.`, { cause: error });
      }
      throw error;
    }

    await recordMergeTargetSha(`after-merge:${branch}`);
  }

  /* ----- Point the real target branch at the merged result ----- */
  const mergeTargetSha = await client.getBranchSha(options.mergeTarget);
  let targetExists = false;
  try {
    await client.getBranchSha(options.target);
    targetExists = true;
  } catch (error) {
    if (!isGitHubHttpError(error, 404)) {
      throw error;
    }
  }

  if (targetExists) {
    await client.updateBranchSha(options.target, mergeTargetSha);
    logger.info(
      `Updated branch '${options.target}' to '${options.mergeTarget}' SHA: ${mergeTargetSha}`,
    );
  } else {
    await client.createBranch(options.target, mergeTargetSha);
    logger.info(
      `Created branch '${options.target}' from '${options.mergeTarget}' SHA: ${mergeTargetSha}`,
    );
  }

  await client.deleteBranch(options.mergeTarget);
  logger.info(`Deleted auto-merge branch '${options.mergeTarget}'.`);

  logger.success(`Done. Branch '${options.target}' now points to ${mergeTargetSha}.`);
  printShaTimeline();
}
