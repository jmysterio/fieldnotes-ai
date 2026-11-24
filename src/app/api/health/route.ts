import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

// Public on purpose: says only whether the app can reach its database.
export async function GET() {
  try {
    await sql`select 1`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
