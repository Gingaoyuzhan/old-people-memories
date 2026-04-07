import { NextResponse } from "next/server";
import { moveGalleryMemory } from "@/lib/server/gallery-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request, context) {
  const { memoryId } = await context.params;
  const body = await request.json().catch(() => null);
  const direction = body?.direction;

  try {
    const result = await moveGalleryMemory(memoryId, direction);
    return NextResponse.json(result);
  } catch (error) {
    if (error.code === "INVALID_DIRECTION") {
      return NextResponse.json(
        {
          error: "移动方向无效。",
        },
        { status: 400 },
      );
    }

    if (error.code === "MEMORY_NOT_FOUND") {
      return NextResponse.json(
        {
          error: "回忆卡片不存在。",
        },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        error: "调整精选顺序失败。",
      },
      { status: 500 },
    );
  }
}
