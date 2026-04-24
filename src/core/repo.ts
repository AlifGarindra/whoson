import { simpleGit } from "simple-git";
import { error } from "../utils/output.js";

export interface RepoInfo {
  user: string;
  email: string;
  branch: string;
  commit: string;
  remote: string;
}

export async function getRepoInfo(): Promise<RepoInfo> {
  const git = simpleGit();

  const isRepo = await git.checkIsRepo().catch(() => false);
  if (!isRepo) {
    error("Not inside a git repository.");
    process.exit(1);
  }

  const [user, email, branch, commit, remotes] = await Promise.all([
    git.raw(["config", "user.name"]).catch(() => "unknown"),
    git.raw(["config", "user.email"]).catch(() => ""),
    git.revparse(["--abbrev-ref", "HEAD"]).catch(() => "HEAD"),
    git.revparse(["HEAD"]).catch(() => ""),
    git.getRemotes(true).catch(() => []),
  ]);

  const remote = remotes[0]?.refs?.fetch ?? "";

  return {
    user: user.trim(),
    email: email.trim(),
    branch: branch.trim(),
    commit: commit.trim(),
    remote: remote.trim(),
  };
}

export function git() {
  return simpleGit();
}
