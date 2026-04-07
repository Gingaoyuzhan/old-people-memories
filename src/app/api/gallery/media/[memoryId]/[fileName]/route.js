import { promises as fs } from "fs";
import { NextResponse } from "next/server";
import {
  guessGalleryImageMimeType,
  resolveGalleryImagePath,
} from "@/lib/server/gallery-media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  const { memoryId, fileName } = await context.params;

  try {
    const filePath = resolveGalleryImagePath(memoryId, fileName);
    const fileBuffer = await fs.readFile(filePath);

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": guessGalleryImageMimeType(fileName),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    const status =
      error.code === "INVALID_MEMORY_ID" || error.code === "INVALID_FILE_NAME"
        ? 400
        : 404;

    return NextResponse.json(
      {
        error: status === 400 ? "图片路径无效。" : "图片不存在。",
      },
      { status },
    );
  }
}
