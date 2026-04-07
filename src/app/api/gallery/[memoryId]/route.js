import { NextResponse } from "next/server";
import { updateGalleryMemory } from "@/lib/server/gallery-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request, context) {
  const { memoryId } = await context.params;
  const body = await request.json().catch(() => null);
  const featured = body?.featured;

  if (typeof featured !== "boolean") {
    return NextResponse.json(
      {
        error: "精选状态无效。",
      },
      { status: 400 },
    );
  }

  try {
    const result = await updateGalleryMemory(memoryId, { featured });

    return NextResponse.json(result);
  } catch (error) {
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
        error: "更新回忆卡片失败。",
      },
      { status: 500 },
    );
  }
}
