// Asks for the owner password and saves only its hash as OWNER_PASSWORD_HASH in .env.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { hashPassword } from "../src/lib/auth/password.ts";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question("New owner password (12+ characters): ");
rl.close();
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
