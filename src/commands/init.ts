import { createInterface } from "readline";
import { getUserStore } from "../core/config.js";
import { success, info } from "../utils/output.js";

function prompt(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

export async function initCommand(): Promise<void> {
  info("whoson init — one-time setup\n");

  const name = await prompt("What's your name? ");
  if (!name) {
    process.stderr.write("Name is required.\n");
    process.exit(1);
  }

  const email = await prompt("Your email? (optional, press enter to skip) ");

  const store = getUserStore();
  store.set("name", name);
  if (email) store.set("email", email);

  success(`Config saved to ${store.path}`);
}
