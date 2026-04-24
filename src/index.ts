#!/usr/bin/env node
import { program } from "commander";
import { initCommand } from "./commands/init.js";
import { startCommand } from "./commands/start.js";
import { doneCommand } from "./commands/done.js";
import { statusCommand } from "./commands/status.js";
import { logCommand } from "./commands/log.js";
import { syncCommand } from "./commands/sync.js";
import { error } from "./utils/output.js";

program
  .name("whoson")
  .description("Early warning when teammates work on the same files")
  .version("1.0.0");

program
  .command("init")
  .description("One-time setup: save your name and email")
  .action(() => wrap(initCommand()));

program
  .command("start <file>")
  .description("Mark that you're starting work on a file")
  .action((file: string) => wrap(startCommand(file)));

program
  .command("done [file]")
  .description("Mark a file (or all files) as done")
  .option("-a, --all", "Mark all your active sessions as done")
  .action((file: string | undefined, opts: { all: boolean }) =>
    wrap(doneCommand(file, opts))
  );

program
  .command("status")
  .description("Show who is currently working on what")
  .option("--max-age <duration>", "Only show sessions newer than this (e.g. 4h, 1d)")
  .action((opts: { maxAge?: string }) => wrap(statusCommand(opts)));

program
  .command("log")
  .description("Show recent activity history")
  .option("--since <duration>", "How far back to look (e.g. 2d, 1w)")
  .option("--file <path>", "Filter by file path")
  .action((opts: { since?: string; file?: string }) => wrap(logCommand(opts)));

program
  .command("sync")
  .description("Manually push/pull git notes to/from remote")
  .action(() => wrap(syncCommand()));

process.on("SIGINT", () => {
  process.stdout.write("\n");
  process.exit(0);
});

program.parse();

function wrap(p: Promise<void>): void {
  p.catch((err: unknown) => {
    error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
