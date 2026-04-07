import { NextResponse } from "next/server";
import {
  createGalleryMemory,
  listGalleryMemories,
} from "@/lib/server/gallery-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const items = await listGalleryMemories();

  return NextResponse.json({
    featuredCount: items.filter((item) => item.featured).length,
    items,
    total: items.length,
  });
}

export async function POST(request) {
  const formData = await request.formData().catch(() => null);
  const imageFile = formData?.get("image");
  const title = formData?.get("title");
  const date = formData?.get("date");
  const year = formData?.get("year");
  const story = formData?.get("story");
  const tags = formData?.get("tags");
  const featured = formData?.get("featured");

  try {
    const result = await createGalleryMemory({
      imageFile: imageFile instanceof File ? imageFile : null,
      title: typeof title === "string" ? title : "",
      date: typeof date === "string" ? date : "",
      year: typeof year === "string" ? year : "",
      story: typeof story === "string" ? story : "",
      tags: typeof tags === "string" ? tags : "",
      featured: featured === "true",
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error.code === "IMAGE_REQUIRED") {
      return NextResponse.json(
        {
          error: "请先选择一张图片。",
        },
        { status: 400 },
      );
    }

    if (error.code === "IMAGE_TOO_LARGE") {
      return NextResponse.json(
        {
          error: "图片不能超过 10MB。",
        },
        { status: 413 },
      );
    }

    if (error.code === "UNSUPPORTED_IMAGE_TYPE") {
      return NextResponse.json(
        {
          error: "仅支持 PNG、JPG、JPEG、WEBP 或 GIF 图片。",
        },
        { status: 415 },
      );
    }

    return NextResponse.json(
      {
        error: error.message || "上传展馆图片失败。",
      },
      { status: 500 },
    );
  }
}
