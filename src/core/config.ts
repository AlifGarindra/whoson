import { readFileSync } from "fs";
import { join } from "path";
import os from "os";
import Conf from "conf";

export interface WhosonConfig {
  sessionExpiry: string;
  logWindow: string;
  warnIfOlderThan: string;
  name?: string;
  email?: string;
}

const DEFAULTS: WhosonConfig = {
  sessionExpiry: "8h",
  logWindow: "7d",
  warnIfOlderThan: "4h",
};

function loadProjectConfig(): Partial<WhosonConfig> {
  try {
    const raw = readFileSync(join(process.cwd(), "whoson.config.json"), "utf8");
    return JSON.parse(raw) as Partial<WhosonConfig>;
  } catch {
    return {};
  }
}

function loadUserConfig(): Partial<WhosonConfig> {
  try {
    const store = new Conf<Partial<WhosonConfig>>({
      projectName: "whoson",
      cwd: join(os.homedir(), ".config", "whoson"),
    });
    return store.store;
  } catch {
    return {};
  }
}

export function getConfig(overrides: Partial<WhosonConfig> = {}): WhosonConfig {
  const project = loadProjectConfig();
  const user = loadUserConfig();
  return { ...DEFAULTS, ...project, ...user, ...overrides };
}

export function getUserStore(): Conf<Partial<WhosonConfig>> {
  return new Conf<Partial<WhosonConfig>>({
    projectName: "whoson",
    cwd: join(os.homedir(), ".config", "whoson"),
  });
}
