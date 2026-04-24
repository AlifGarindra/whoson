import { readNotes, writeNotes } from "../core/notes.js";
import { getRepoInfo } from "../core/repo.js";
import { getConfig } from "../core/config.js";
import { HistoryEntry } from "../core/store.js";
import { success, warn } from "../utils/output.js";
import chalk from "chalk";

export async function doneCommand(
  file: string | undefined,
  opts: { all: boolean }
): Promise<void> {
  const config = getConfig();
  const repo = await getRepoInfo();
  const userName = config.name ?? repo.user;

  const state = await readNotes();
  const now = new Date().toISOString();

  let targets = state.sessions.filter((s) => s.user === userName);

  if (!opts.all) {
    if (!file) {
      warn('Provide a file or use --all to mark all your sessions done.');
      process.exit(1);
    }
    targets = targets.filter((s) => s.file === file);
  }

  if (targets.length === 0) {
    warn(opts.all ? "No active sessions found for you." : `No active session for ${file}`);
    return;
  }

  const newHistory: HistoryEntry[] = targets.map((s) => ({
    ...s,
    endedAt: now,
    action: "done",
  }));

  state.sessions = state.sessions.filter(
    (s) => !targets.some((t) => t.user === s.user && t.file === s.file)
  );
  state.history = [...state.history, ...newHistory];

  await writeNotes(state);

  for (const t of targets) {
    success(`Done with ${chalk.bold(t.file)}`);
  }
}
