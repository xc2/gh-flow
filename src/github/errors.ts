/**
 * Check whether an error thrown by Octokit carries a specific HTTP status code.
 */
export function isGitHubHttpError(error: unknown, status: number): boolean {
  return (
    typeof error === "object" && error !== null && "status" in error && error.status === status
  );
}

/**
 * Convert an unknown thrown value into a human-readable error message.
 */
export function formatError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
