import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin, seeOther } from "@/lib/auth";
import { verifyPassword } from "@/lib/auth/password";
import { isLocked, recordFailure, resetFailures } from "@/lib/auth/rate-limit";
import { createSession, SESSION_COOKIE, SESSION_DAYS } from "@/lib/auth/session";

const back = (error: string) => seeOther(`/login?error=${error}`);

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (isLocked()) return back("locked");

  const stored = process.env.OWNER_PASSWORD_HASH;
  if (!stored) return NextResponse.json({ error: "owner password not set" }, { status: 500 });

  const form = await req.formData().catch(() => null);
  const password = form?.get("password");
  if (typeof password !== "string" || password.length === 0 || password.length > 1024) return back("invalid");

  if (!(await verifyPassword(password, stored))) {
    recordFailure();
    return back("invalid");
  }
  resetFailures();

  const res = seeOther("/");
  res.cookies.set(SESSION_COOKIE, await createSession(), {
    httpOnly: true,
    sameSite: "strict",
    secure: req.nextUrl.protocol === "https:", // https behind tailscale serve (Next reads its X-Forwarded-Proto); plain HTTP on the home Wi-Fi fallback
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return res;
}
