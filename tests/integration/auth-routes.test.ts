import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as login } from "@/app/api/login/route";
import { POST as logout } from "@/app/api/logout/route";
import { GET as me } from "@/app/api/me/route";
import { hashPassword } from "@/lib/auth/password";
import { resetFailures } from "@/lib/auth/rate-limit";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { db, sql } from "@/lib/db";
import { sessions } from "@/lib/db/schema";

const BASE = "http://localhost:3000";
const PASSWORD = "test-owner-password";

function loginRequest(password: string, headers: Record<string, string> = {}) {
  const body = new FormData();
  body.set("password", password);
  return new NextRequest(`${BASE}/api/login`, { method: "POST", body, headers: { host: "localhost:3000", ...headers } });
}
const withCookie = (path: string, token: string, method = "GET") =>
  new NextRequest(`${BASE}${path}`, { method, headers: { cookie: `${SESSION_COOKIE}=${token}` } });
const tokenFrom = (res: Response) => res.headers.get("set-cookie")?.match(new RegExp(`${SESSION_COOKIE}=([^;]+)`))?.[1];

beforeAll(async () => {
  process.env.OWNER_PASSWORD_HASH = await hashPassword(PASSWORD);
});
beforeEach(async () => {
  resetFailures();
  await db.delete(sessions);
});
afterAll(async () => {
  await sql.end();
});

describe("protected route /api/me", () => {
  it("returns 401 with no cookie", async () => {
    expect((await me(new NextRequest(`${BASE}/api/me`))).status).toBe(401);
  });

  it("returns 401 with a made-up cookie", async () => {
    expect((await me(withCookie("/api/me", "not-a-real-session"))).status).toBe(401);
  });

  it("returns 401 for an expired session", async () => {
    const token = tokenFrom(await login(loginRequest(PASSWORD)))!;
    await db.update(sessions).set({ expiresAt: new Date(Date.now() - 1000) });
    expect((await me(withCookie("/api/me", token))).status).toBe(401);
  });
});

describe("login and logout", () => {
  it("wrong password redirects back with an error and sets no cookie", async () => {
    const res = await login(loginRequest("wrong"));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/login?error=invalid");
    expect(tokenFrom(res)).toBeUndefined();
  });

  it("right password sets an HttpOnly SameSite=Strict cookie that unlocks /api/me", async () => {
    const res = await login(loginRequest(PASSWORD));
    expect(res.headers.get("location")).toBe("/");
    const cookie = res.headers.get("set-cookie")!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect((await me(withCookie("/api/me", tokenFrom(res)!))).status).toBe(200);
  });

  it("stores only a hash of the session token", async () => {
    const token = tokenFrom(await login(loginRequest(PASSWORD)))!;
    const rows = await db.select().from(sessions);
    expect(rows).toHaveLength(1);
    expect(rows[0].id).not.toBe(token);
  });

  it("redirects with relative paths so a phone on the LAN stays on the laptop's address", async () => {
    const res = await logout(withCookie("/api/logout", "x", "POST"));
    expect(res.headers.get("location")).toBe("/login");
  });

  it("logout kills the session, so the old cookie gets 401", async () => {
    const token = tokenFrom(await login(loginRequest(PASSWORD)))!;
    await logout(withCookie("/api/logout", token, "POST"));
    expect((await me(withCookie("/api/me", token))).status).toBe(401);
  });

  it("rejects a login form posted from another website", async () => {
    const res = await login(loginRequest(PASSWORD, { origin: "http://evil.example" }));
    expect(res.status).toBe(403);
  });

  // `tailscale serve` keeps the Host header (with its :8443 port) and tells Next the browser used https.
  it("signs in behind tailscale serve with a Secure cookie, and still blocks other sites there", async () => {
    const ts = "laptop.tailnet.ts.net:8443";
    const viaTailscale = (origin: string) => {
      const body = new FormData();
      body.set("password", PASSWORD);
      return new NextRequest(`https://${ts}/api/login`, { method: "POST", body, headers: { host: ts, origin } });
    };
    const res = await login(viaTailscale(`https://${ts}`));
    expect(res.status).toBe(303);
    expect(res.headers.get("set-cookie")).toMatch(/; Secure/i);
    expect((await login(viaTailscale("https://evil.example"))).status).toBe(403);
    expect((await login(viaTailscale("https://laptop.tailnet.ts.net"))).status).toBe(403); // same name, wrong port
    // plain-http home Wi-Fi fallback keeps a non-Secure cookie, or the browser would drop it
    expect((await login(loginRequest(PASSWORD))).headers.get("set-cookie")).not.toMatch(/; Secure/i);
  });

  it("locks login after 5 wrong passwords, even for the right one", async () => {
    for (let i = 0; i < 5; i++) await login(loginRequest("wrong"));
    const res = await login(loginRequest(PASSWORD));
    expect(res.headers.get("location")).toBe("/login?error=locked");
    expect(tokenFrom(res)).toBeUndefined();
  });
});
