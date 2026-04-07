import { promises as fs } from "fs";
import path from "path";

const GALLERY_MEDIA_DIR = path.join(process.cwd(), "data", "gallery-media");
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const ALLOWED_IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp", "gif"]);
const MIME_TYPE_TO_EXTENSION = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

function createGalleryMediaError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

function assertSafePathSegment(value, code) {
  if (
    !value ||
    typeof value !== "string" ||
    value.includes("..") ||
    value.includes("/") ||
    value.includes("\\")
  ) {
    throw createGalleryMediaError(code);
  }

  return value;
}

function resolveImageExtension(imageFile) {
  const nameExtension = path.extname(imageFile.name || "").replace(".", "").toLowerCase();

  if (ALLOWED_IMAGE_EXTENSIONS.has(nameExtension)) {
    return nameExtension;
  }

  return MIME_TYPE_TO_EXTENSION.get(imageFile.type) ?? null;
}

export async function saveGalleryImage(memoryId, imageFile) {
  if (!(imageFile instanceof File)) {
    throw createGalleryMediaError("IMAGE_REQUIRED");
  }

  if (imageFile.size <= 0) {
    throw createGalleryMediaError("IMAGE_REQUIRED");
  }

  if (imageFile.size > MAX_IMAGE_SIZE) {
    throw createGalleryMediaError("IMAGE_TOO_LARGE");
  }

  const extension = resolveImageExtension(imageFile);

  if (!extension) {
    throw createGalleryMediaError("UNSUPPORTED_IMAGE_TYPE");
  }

  const safeMemoryId = assertSafePathSegment(memoryId, "INVALID_MEMORY_ID");
  const fileName = `cover-${Date.now()}.${extension}`;
  const targetDir = path.join(GALLERY_MEDIA_DIR, safeMemoryId);
  const targetPath = path.join(targetDir, fileName);
  const buffer = Buffer.from(await imageFile.arrayBuffer());

  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(targetPath, buffer);

  return {
    fileName,
    imageUrl: `/api/gallery/media/${safeMemoryId}/${fileName}`,
  };
}

export function resolveGalleryImagePath(memoryId, fileName) {
  const safeMemoryId = assertSafePathSegment(memoryId, "INVALID_MEMORY_ID");
  const safeFileName = assertSafePathSegment(fileName, "INVALID_FILE_NAME");

  return path.join(GALLERY_MEDIA_DIR, safeMemoryId, safeFileName);
}

export function guessGalleryImageMimeType(fileName) {
  const extension = path.extname(fileName).replace(".", "").toLowerCase();

  switch (extension) {
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    default:
      return "application/octet-stream";
  }
}
