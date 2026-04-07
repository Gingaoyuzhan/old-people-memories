import { NextResponse } from "next/server";
import {
  deleteInterviewSession,
  getInterviewSession,
  updateInterviewSessionStatus,
} from "@/lib/server/interview-service";
import {
  deleteInterviewMedia,
  getVoiceCapabilities,
} from "@/lib/server/voice-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  const { sessionId } = await context.params;
  const session = await getInterviewSession(sessionId);

  if (!session) {
    return NextResponse.json(
      {
        error: "访谈会话不存在。",
      },
      { status: 404 },
    );
  }

  return NextResponse.json({
    capabilities: getVoiceCapabilities(),
    session,
  });
}

export async function PATCH(request, context) {
  const { sessionId } = await context.params;
  const body = await request.json().catch(() => null);
  const status = body?.status;

  try {
    const result = await updateInterviewSessionStatus(sessionId, status);

    return NextResponse.json({
      capabilities: getVoiceCapabilities(),
      ...result,
    });
  } catch (error) {
    if (error.code === "INVALID_STATUS") {
      return NextResponse.json(
        {
          error: "会话状态无效。",
        },
        { status: 400 },
      );
    }

    if (error.code === "SESSION_NOT_FOUND") {
      return NextResponse.json(
        {
          error: "访谈会话不存在。",
        },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        error: "更新访谈会话失败。",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(_request, context) {
  const { sessionId } = await context.params;

  try {
    const result = await deleteInterviewSession(sessionId);
    await deleteInterviewMedia(sessionId);

    return NextResponse.json({
      deletedSessionId: sessionId,
      deletedSession: result.session,
    });
  } catch (error) {
    if (error.code === "SESSION_NOT_FOUND") {
      return NextResponse.json(
        {
          error: "访谈会话不存在。",
        },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        error: "删除访谈会话失败。",
      },
      { status: 500 },
    );
  }
}
