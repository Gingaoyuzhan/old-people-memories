import { promises as fs } from "fs";
import { NextResponse } from "next/server";
import { resolveAudioFilePath } from "@/lib/server/voice-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function guessMimeType(fileName) {
  if (fileName.endsWith(".mp3")) {
    return "audio/mpeg";
  }

  if (fileName.endsWith(".wav")) {
    return "audio/wav";
  }

  if (fileName.endsWith(".ogg")) {
    return "audio/ogg";
  }

  if (fileName.endsWith(".mp4")) {
    return "audio/mp4";
  }

  return "audio/webm";
}

export async function GET(_request, context) {
  const { scope, sessionId, fileName } = await context.params;

  try {
    const filePath = resolveAudioFilePath(scope, sessionId, fileName);
    const fileBuffer = await fs.readFile(filePath);

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": guessMimeType(fileName),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    const status = error.code === "INVALID_SCOPE" ? 400 : 404;

    return NextResponse.json(
      {
        error: status === 400 ? "媒体路径无效。" : "音频文件不存在。",
      },
      { status },
    );
  }
}
