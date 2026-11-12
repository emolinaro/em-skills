export function shouldRetry(attempt: number, limit: number): boolean {
  return attempt < limit;
}

export function retryDelayMs(attempt: number): number {
  return Math.min(100 * 2 ** attempt, 5000);
}
