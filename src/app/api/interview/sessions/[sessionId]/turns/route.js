import { NextResponse } from "next/server";
import { appendInterviewTurn } from "@/lib/server/interview-service";
import { getVoiceCapabilities } from "@/lib/server/voice-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request, context) {
  const { sessionId } = await context.params;
  const body = await request.json().catch(() => null);
  const content = body?.content;

  try {
    const result = await appendInterviewTurn(sessionId, content);
    return NextResponse.json(
      {
        ...result,
        capabilities: getVoiceCapabilities(),
      },
      { status: 201 },
    );
  } catch (error) {
    if (error.code === "EMPTY_CONTENT") {
      return NextResponse.json(
        {
          error: "提交内容不能为空。",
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
        error: "写入访谈内容时发生错误。",
      },
      { status: 500 },
    );
  }
}
