const DURATION_RE = /^(\d+)(h|d|w)$/;

const MULTIPLIERS: Record<string, number> = {
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
};

export function parseDuration(str: string): number {
  const match = DURATION_RE.exec(str.trim());
  if (!match) {
    throw new Error(
      `Invalid duration format: "${str}". Use formats like "2d", "4h", "1w".`
    );
  }
  return parseInt(match[1], 10) * MULTIPLIERS[match[2]];
}

export function formatRelative(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hour${diffHr !== 1 ? "s" : ""} ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} day${diffDay !== 1 ? "s" : ""} ago`;
  const diffWk = Math.floor(diffDay / 7);
  return `${diffWk} week${diffWk !== 1 ? "s" : ""} ago`;
}
