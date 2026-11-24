import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin } from "@/lib/auth";
import { verifyPassword } from "@/lib/auth/password";
import { isLocked, recordFailure, resetFailures } from "@/lib/auth/rate-limit";
import { createSession, SESSION_COOKIE, SESSION_DAYS } from "@/lib/auth/session";

const back = (req: NextRequest, error: string) =>
  NextResponse.redirect(new URL(`/login?error=${error}`, req.url), 303);

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (isLocked()) return back(req, "locked");

  const stored = process.env.OWNER_PASSWORD_HASH;
  if (!stored) return NextResponse.json({ error: "owner password not set" }, { status: 500 });

  const form = await req.formData().catch(() => null);
  const password = form?.get("password");
  if (typeof password !== "string" || password.length === 0 || password.length > 1024) return back(req, "invalid");

  if (!(await verifyPassword(password, stored))) {
    recordFailure();
    return back(req, "invalid");
  }
  resetFailures();

  const res = NextResponse.redirect(new URL("/", req.url), 303);
  res.cookies.set(SESSION_COOKIE, await createSession(), {
    httpOnly: true,
    sameSite: "strict",
    secure: req.nextUrl.protocol === "https:", // home LAN is plain HTTP for now
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return res;
}
