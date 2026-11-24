import { NextResponse, type NextRequest } from "next/server";
import { denyUnlessOwner } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const denied = await denyUnlessOwner(req);
  if (denied) return denied;
  return NextResponse.json({ owner: true });
}
