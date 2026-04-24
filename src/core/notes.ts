import { simpleGit } from "simple-git";
import { parseState, serializeState, mergeStates, WhosonState } from "./store.js";
import { warn } from "../utils/output.js";

const NOTES_REF = "refs/notes/whoson";

export async function readNotes(): Promise<WhosonState> {
  const git = simpleGit();

  // Try to fetch latest notes from remote first
  try {
    await git.raw(["fetch", "origin", NOTES_REF]);
  } catch {
    // Offline or no remote — continue with local notes
  }

  try {
    const commit = await git.revparse(["HEAD"]);
    const raw = await git.raw(["notes", `--ref=${NOTES_REF}`, "show", commit.trim()]);
    return parseState(raw);
  } catch {
    return { sessions: [], history: [] };
  }
}

export async function writeNotes(state: WhosonState): Promise<void> {
  const git = simpleGit();
  const commit = (await git.revparse(["HEAD"])).trim();
  const serialized = serializeState(state);

  // Read existing notes to merge (handles concurrent writes)
  let existing: WhosonState = { sessions: [], history: [] };
  try {
    const raw = await git.raw(["notes", `--ref=${NOTES_REF}`, "show", commit]);
    existing = parseState(raw);
  } catch {
    // No existing notes yet
  }

  const merged = mergeStates(existing, state);

  await git.raw([
    "notes",
    `--ref=${NOTES_REF}`,
    "add",
    "-f",
    "-m",
    serializeState(merged),
    commit,
  ]);

  // Push notes to remote
  try {
    await git.raw(["push", "origin", NOTES_REF]);
  } catch {
    warn("Remote sync failed — changes saved locally.");
  }
}

export async function syncNotes(): Promise<{ pulled: boolean; pushed: boolean }> {
  const git = simpleGit();
  let pulled = false;
  let pushed = false;

  try {
    await git.raw(["fetch", "origin", NOTES_REF]);
    pulled = true;
  } catch {
    // no remote or offline
  }

  try {
    await git.raw(["push", "origin", NOTES_REF]);
    pushed = true;
  } catch {
    // no remote or offline
  }

  return { pulled, pushed };
}
