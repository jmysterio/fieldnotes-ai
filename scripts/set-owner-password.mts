// Asks for the owner password and saves only its hash as OWNER_PASSWORD_HASH in .env.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hashPassword } from "../src/lib/auth/password.ts";

// Readline echoes typed keys to its output; muting that output keeps the password off the screen.
let muted = false;
const output = new Writable({
  write(chunk, _enc, done) {
    if (!muted) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();

async function askHidden(prompt: string): Promise<string> {
  process.stdout.write(prompt);
  muted = true;
  const { value } = await lines.next();
  muted = false;
  process.stdout.write("\n");
  return value ?? "";
}

const password = await askHidden("New owner password (12+ characters, hidden as you type): ");
const again = await askHidden("Type it again: ");
rl.close();
if (password !== again) {
  console.error("Those didn't match. Nothing changed.");
  process.exit(1);
}
if (password.length < 12) {
  console.error("Too short. Nothing changed.");
  process.exit(1);
}

const line = `OWNER_PASSWORD_HASH=${await hashPassword(password)}`;
const env = existsSync(".env") ? readFileSync(".env", "utf8") : "";
const next = /^OWNER_PASSWORD_HASH=.*$/m.test(env)
  ? env.replace(/^OWNER_PASSWORD_HASH=.*$/m, line)
  : `${env.trimEnd()}\n${line}\n`;
writeFileSync(".env", next);
console.log("Saved. Restart the app to use the new password.");
