import { createInterface } from "readline";
import { readNotes, writeNotes } from "../core/notes.js";
import { getRepoInfo } from "../core/repo.js";
import { getConfig } from "../core/config.js";
import { pruneExpired } from "../core/store.js";
import { success, warn, info } from "../utils/output.js";
import { formatRelative, parseDuration } from "../utils/time.js";
import chalk from "chalk";

function ask(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (a) => { rl.close(); resolve(a.trim().toLowerCase()); });
  });
}

export async function startCommand(file: string): Promise<void> {
  const config = getConfig();
  const repo = await getRepoInfo();

  const userName = config.name ?? repo.user;
  const userEmail = config.email ?? repo.email;

  if (!userName || userName === "unknown") {
    warn('No username configured. Run "whoson init" first.');
  }

  let state = await readNotes();
  state = pruneExpired(state, config.sessionExpiry);

  const warnMs = parseDuration(config.warnIfOlderThan);
  const now = Date.now();

  const conflicts = state.sessions.filter(
    (s) => s.file === file && s.user !== userName
  );

  if (conflicts.length > 0) {
    for (const c of conflicts) {
      const age = now - new Date(c.startedAt).getTime();
      const stale = age > warnMs;
      const when = formatRelative(new Date(c.startedAt));

      if (stale) {
        warn(`${chalk.bold(c.user)} was working on this file`);
        info(`  Started: ${when}  (might be stale)`);
        info(`  Branch: ${c.branch}`);
      } else {
        warn(`Heads up! ${chalk.bold(c.user)} is already working on this file`);
        info(`  Started: ${when}`);
        info(`  Branch: ${c.branch}`);
      }
    }

    const answer = await ask("\nContinue anyway? (y/n) ");
    if (answer !== "y" && answer !== "yes") {
      info("Aborted.");
      return;
    }
  }

  // Remove any existing session for this user+file, then add new one
  state.sessions = state.sessions.filter(
    (s) => !(s.user === userName && s.file === file)
  );
  state.sessions.push({
    user: userName,
    email: userEmail,
    file,
    branch: repo.branch,
    startedAt: new Date().toISOString(),
  });

  await writeNotes(state);
  success(`Marked as working on ${chalk.bold(file)}`);
}
