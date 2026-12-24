import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth";

// The specs moved onto the board. This keeps old links working.
export default async function SpecsPage() {
  await requireOwner();
  redirect("/board#export-specs");
}
