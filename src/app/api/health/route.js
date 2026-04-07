import { NextResponse } from "next/server";
import { STORE_FILE, readStore } from "@/lib/server/store";
import { getVoiceCapabilities } from "@/lib/server/voice-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const state = await readStore();

  return NextResponse.json({
    status: "ok",
    storage: "file",
    storeFile: STORE_FILE,
    galleryMemories: state.galleryMemories.length,
    interviewSessions: state.interviewSessions.length,
    voice: getVoiceCapabilities(),
    timestamp: new Date().toISOString(),
  });
}
