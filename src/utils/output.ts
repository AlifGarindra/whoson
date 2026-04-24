import chalk from "chalk";

const useColor = process.stdout.isTTY;

function color(fn: (s: string) => string, text: string): string {
  return useColor ? fn(text) : text;
}

export function info(message: string): void {
  process.stdout.write(message + "\n");
}

export function success(message: string): void {
  process.stdout.write(color(chalk.green, `✓ ${message}`) + "\n");
}

export function warn(message: string): void {
  process.stdout.write(color(chalk.yellow, `⚠ ${message}`) + "\n");
}

export function error(message: string): void {
  process.stderr.write(color(chalk.red, `✗ ${message}`) + "\n");
}

export function table(rows: string[][]): void {
  if (rows.length === 0) return;

  const widths = rows[0].map((_, i) =>
    Math.max(...rows.map((r) => (r[i] ?? "").length))
  );

  for (const row of rows) {
    const line = row
      .map((cell, i) => cell.padEnd(widths[i]))
      .join("  ");
    process.stdout.write(line + "\n");
  }
}
