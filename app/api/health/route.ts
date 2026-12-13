/**
 * GET /api/health
 * Returns 200 if the server and DB are reachable.
 * Used by the testing checklist and monitoring.
 */

import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // A lightweight query to verify DB connectivity
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, db: "connected" });
  } catch (err) {
    console.error("[health] DB check failed:", err);
    return NextResponse.json({ ok: false, db: "unreachable" }, { status: 503 });
  }
}
