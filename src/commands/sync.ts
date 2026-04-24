import { syncNotes } from "../core/notes.js";
import { success, warn, info } from "../utils/output.js";

export async function syncCommand(): Promise<void> {
  info("Syncing git notes...");
  const { pulled, pushed } = await syncNotes();

  if (pulled) success("Pulled notes from remote.");
  else warn("Could not pull notes (no remote or offline).");

  if (pushed) success("Pushed notes to remote.");
  else warn("Could not push notes (no remote or offline).");
}
