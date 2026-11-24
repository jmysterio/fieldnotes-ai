import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { isOwnerSession, SESSION_COOKIE } from "./session";

/** Route handlers: returns a 401 response to send back, or null when the owner is signed in. */
export async function denyUnlessOwner(req: NextRequest): Promise<NextResponse | null> {
  if (await isOwnerSession(req.cookies.get(SESSION_COOKIE)?.value)) return null;
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}

/** Pages: sends the browser to /login unless the owner is signed in. */
export async function requireOwner(): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isOwnerSession(token))) redirect("/login");
}

/** 303 redirect with a relative Location: behind `next start -H 0.0.0.0`, req.url says 0.0.0.0, which a phone can't reach. */
export const seeOther = (path: string) => new NextResponse(null, { status: 303, headers: { Location: path } });

/** Blocks form posts from other sites. Browsers always send Origin on POST. */
export function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients (curl, tests) don't send it
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
