import { readNotes } from "../core/notes.js";
import { getConfig } from "../core/config.js";
import { info, table } from "../utils/output.js";
import { formatRelative, parseDuration } from "../utils/time.js";
import chalk from "chalk";

export async function logCommand(opts: {
  since?: string;
  file?: string;
}): Promise<void> {
  const config = getConfig();
  const windowStr = opts.since ?? config.logWindow;
  const windowMs = parseDuration(windowStr);
  const now = Date.now();

  const state = await readNotes();

  let entries = state.history.filter(
    (h) => now - new Date(h.startedAt).getTime() <= windowMs
  );

  if (opts.file) {
    entries = entries.filter((h) => h.file === opts.file);
  }

  if (entries.length === 0) {
    info(`No activity in the last ${windowStr}.`);
    return;
  }

  // Sort newest first
  entries.sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  );

  info(chalk.bold(`Activity (last ${windowStr}):`));
  table(
    entries.map((h) => [
      chalk.cyan(h.user),
      chalk.dim(h.action),
      h.file,
      formatRelative(new Date(h.startedAt)),
    ])
  );
}
