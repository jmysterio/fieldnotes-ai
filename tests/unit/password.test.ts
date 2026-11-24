import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

describe("password hashing", () => {
  it("accepts the right password and rejects a wrong one", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(await verifyPassword("correct horse battery", stored)).toBe(true);
    expect(await verifyPassword("correct horse batterY", stored)).toBe(false);
  });

  it("never stores the password itself and salts every hash", async () => {
    const a = await hashPassword("same password");
    const b = await hashPassword("same password");
    expect(a).not.toContain("same password");
    expect(a).not.toBe(b);
    expect(a).not.toContain("$"); // '$' would be expanded by Next's .env loader
  });

  it("rejects malformed stored hashes instead of throwing", async () => {
    for (const bad of ["", "plain", "scrypt:1:2", "bcrypt:16384:8:1:abc:def", "scrypt:16384:8:1:abc:short"]) {
      expect(await verifyPassword("x", bad)).toBe(false);
    }
  });
});
