import { readNotes } from "../core/notes.js";
import { getConfig } from "../core/config.js";
import { pruneExpired } from "../core/store.js";
import { info, table, warn } from "../utils/output.js";
import { formatRelative, parseDuration } from "../utils/time.js";
import chalk from "chalk";

export async function statusCommand(opts: { maxAge?: string }): Promise<void> {
  const config = getConfig();
  let state = await readNotes();
  state = pruneExpired(state, config.sessionExpiry);

  const filterMs = opts.maxAge ? parseDuration(opts.maxAge) : null;
  const warnMs = parseDuration(config.warnIfOlderThan);
  const now = Date.now();

  let sessions = state.sessions;
  if (filterMs !== null) {
    sessions = sessions.filter(
      (s) => now - new Date(s.startedAt).getTime() <= filterMs
    );
  }

  if (sessions.length === 0) {
    info("No active sessions.");
    return;
  }

  const active = sessions.filter(
    (s) => now - new Date(s.startedAt).getTime() <= warnMs
  );
  const stale = sessions.filter(
    (s) => now - new Date(s.startedAt).getTime() > warnMs
  );

  if (active.length > 0) {
    info(chalk.bold("Active sessions:"));
    table(
      active.map((s) => [
        chalk.cyan(s.user),
        s.file,
        chalk.dim(`(${s.branch})`),
        chalk.dim("—"),
        formatRelative(new Date(s.startedAt)),
      ])
    );
  }

  if (stale.length > 0) {
    info("");
    info(chalk.bold("Stale sessions (might be old):"));
    table(
      stale.map((s) => [
        chalk.cyan(s.user),
        s.file,
        chalk.dim(`(${s.branch})`),
        chalk.dim("—"),
        formatRelative(new Date(s.startedAt)),
        chalk.yellow("⚠ might be stale"),
      ])
    );
  }
}
