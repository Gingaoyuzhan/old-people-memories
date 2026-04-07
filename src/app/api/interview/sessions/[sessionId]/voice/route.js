import { NextResponse } from "next/server";
import { processInterviewVoiceTurn } from "@/lib/server/voice-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request, context) {
  const { sessionId } = await context.params;
  const formData = await request.formData().catch(() => null);
  const audioFile = formData?.get("audio");
  const clientTranscript = formData?.get("clientTranscript");

  try {
    const result = await processInterviewVoiceTurn(sessionId, {
      audioFile: audioFile instanceof File ? audioFile : null,
      clientTranscript:
        typeof clientTranscript === "string" ? clientTranscript : "",
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error.code === "TRANSCRIPTION_UNAVAILABLE") {
      return NextResponse.json(
        {
          error: "录音已收到，但当前没有可用的转写结果。",
        },
        { status: 422 },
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

    if (error.code === "EMPTY_CONTENT") {
      return NextResponse.json(
        {
          error: "转写内容不能为空。",
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        error: error.message || "处理语音访谈时发生错误。",
      },
      { status: 500 },
    );
  }
}
