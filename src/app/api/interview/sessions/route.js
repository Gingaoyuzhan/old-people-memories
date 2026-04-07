import { NextResponse } from "next/server";
import {
  createInterviewSession,
  listInterviewSessions,
} from "@/lib/server/interview-service";
import { getVoiceCapabilities } from "@/lib/server/voice-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sessions = await listInterviewSessions();

  return NextResponse.json({
    capabilities: getVoiceCapabilities(),
    sessions,
    total: sessions.length,
  });
}

export async function POST() {
  const session = await createInterviewSession();

  return NextResponse.json(
    {
      capabilities: getVoiceCapabilities(),
      session,
    },
    { status: 201 },
  );
}
