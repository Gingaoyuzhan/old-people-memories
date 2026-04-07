import { randomUUID } from "crypto";
import { readStore, updateStore } from "./store";
import { saveGalleryImage } from "./gallery-media";

function toFeaturedOrder(memory) {
  const value = Number.parseInt(memory.featuredOrder, 10);
  return Number.isNaN(value) ? 9999 : value;
}

function toSortableYear(memory) {
  const year = Number.parseInt(memory.year, 10);
  return Number.isNaN(year) ? 9999 : year;
}

function compareGalleryMemories(left, right) {
  if (Boolean(left.featured) !== Boolean(right.featured)) {
    return Number(Boolean(right.featured)) - Number(Boolean(left.featured));
  }

  if (left.featured && right.featured) {
    const orderDelta = toFeaturedOrder(left) - toFeaturedOrder(right);

    if (orderDelta !== 0) {
      return orderDelta;
    }
  }

  const yearDelta = toSortableYear(left) - toSortableYear(right);

  if (yearDelta !== 0) {
    return yearDelta;
  }

  return left.title.localeCompare(right.title, "zh-CN");
}

function syncSessionMemories(state, galleryMemoryMap) {
  return state.interviewSessions.map((session) => ({
    ...session,
    extractedMemories: session.extractedMemories.map((memory) => {
      const syncedMemory = galleryMemoryMap.get(memory.id);
      return syncedMemory
        ? {
            ...memory,
            featured: syncedMemory.featured,
            featuredOrder: syncedMemory.featuredOrder,
          }
        : memory;
    }),
  }));
}

function rebalanceFeaturedOrders(galleryMemories) {
  const featuredIdsInOrder = [...galleryMemories]
    .filter((memory) => memory.featured)
    .sort(compareGalleryMemories)
    .map((memory) => memory.id);

  const orderMap = new Map(
    featuredIdsInOrder.map((memoryId, index) => [memoryId, index + 1]),
  );

  return galleryMemories.map((memory) => ({
    ...memory,
    featured: Boolean(memory.featured),
    featuredOrder: memory.featured ? orderMap.get(memory.id) ?? null : null,
  }));
}

function getNextFeaturedOrder(galleryMemories) {
  const maxOrder = galleryMemories.reduce((currentMax, memory) => {
    if (!memory.featured) {
      return currentMax;
    }

    return Math.max(currentMax, toFeaturedOrder(memory));
  }, 0);

  return maxOrder + 1;
}

function extractYear(dateText) {
  const match = String(dateText || "").match(/(19|20)\d{2}/);
  return match ? Number.parseInt(match[0], 10) : null;
}

function parseMemoryYear(rawYear, rawDate) {
  const explicitYear = Number.parseInt(rawYear, 10);

  if (!Number.isNaN(explicitYear)) {
    return explicitYear;
  }

  return extractYear(rawDate) ?? new Date().getFullYear();
}

function parseMemoryTags(rawTags) {
  if (Array.isArray(rawTags)) {
    return rawTags
      .map((tag) => String(tag || "").trim())
      .filter(Boolean)
      .slice(0, 8);
  }

  return String(rawTags || "")
    .split(/[,，、\n]/)
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function buildDefaultTitle(fileName) {
  const stem = String(fileName || "")
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();

  return stem || "新上传的回忆";
}

export async function listGalleryMemories() {
  const state = await readStore();

  return [...state.galleryMemories].sort(compareGalleryMemories);
}

export async function createGalleryMemory({
  imageFile,
  title = "",
  date = "",
  year = "",
  story = "",
  tags = "",
  featured = false,
} = {}) {
  const memoryId = `upload-memory-${randomUUID()}`;
  const imageAsset = await saveGalleryImage(memoryId, imageFile);
  const normalizedTitle = String(title || "").trim() || buildDefaultTitle(imageFile?.name);
  const normalizedDate = String(date || "").trim() || `${parseMemoryYear(year, date)} 新上传`;
  const normalizedStory =
    String(story || "").trim() || "这张照片刚刚进入展馆，故事内容还可以继续补充。";
  const normalizedTags = parseMemoryTags(tags);
  const normalizedFeatured = Boolean(featured);
  let payload = null;

  await updateStore((state) => {
    const memory = {
      id: memoryId,
      title: normalizedTitle,
      date: normalizedDate,
      year: parseMemoryYear(year, normalizedDate),
      imageUrl: imageAsset.imageUrl,
      story: normalizedStory,
      featured: normalizedFeatured,
      featuredOrder: normalizedFeatured ? getNextFeaturedOrder(state.galleryMemories) : null,
      tags: normalizedTags,
      source: "upload",
      createdAt: new Date().toISOString(),
    };
    const galleryMemories = rebalanceFeaturedOrders([
      ...state.galleryMemories,
      memory,
    ]);
    const galleryMemoryMap = new Map(
      galleryMemories.map((galleryMemory) => [galleryMemory.id, galleryMemory]),
    );

    payload = {
      memory: galleryMemoryMap.get(memoryId),
    };

    return {
      ...state,
      galleryMemories,
      interviewSessions: syncSessionMemories(state, galleryMemoryMap),
    };
  });

  return payload;
}

export async function updateGalleryMemory(memoryId, patch = {}) {
  let payload = null;

  await updateStore((state) => {
    const memoryIndex = state.galleryMemories.findIndex(
      (memory) => memory.id === memoryId,
    );

    if (memoryIndex === -1) {
      const error = new Error("MEMORY_NOT_FOUND");
      error.code = "MEMORY_NOT_FOUND";
      throw error;
    }

    const currentMemory = state.galleryMemories[memoryIndex];
    const nextMemory = {
      ...currentMemory,
      ...patch,
      featured:
        typeof patch.featured === "boolean"
          ? patch.featured
          : Boolean(currentMemory.featured),
    };
    const nextFeatured = Boolean(nextMemory.featured);
    const explicitOrder = Number.parseInt(patch.featuredOrder, 10);

    if (!nextFeatured) {
      nextMemory.featuredOrder = null;
    } else if (!Number.isNaN(explicitOrder)) {
      nextMemory.featuredOrder = explicitOrder;
    } else if (!currentMemory.featured) {
      nextMemory.featuredOrder = getNextFeaturedOrder(state.galleryMemories);
    } else {
      nextMemory.featuredOrder = currentMemory.featuredOrder ?? getNextFeaturedOrder(state.galleryMemories);
    }

    let galleryMemories = [...state.galleryMemories];
    galleryMemories[memoryIndex] = nextMemory;
    galleryMemories = rebalanceFeaturedOrders(galleryMemories);
    const galleryMemoryMap = new Map(
      galleryMemories.map((memory) => [memory.id, memory]),
    );

    const interviewSessions = syncSessionMemories(state, galleryMemoryMap);

    payload = {
      memory: galleryMemoryMap.get(memoryId),
    };

    return {
      ...state,
      galleryMemories,
      interviewSessions,
    };
  });

  return payload;
}

export async function moveGalleryMemory(memoryId, direction) {
  const allowedDirections = new Set(["up", "down"]);

  if (!allowedDirections.has(direction)) {
    const error = new Error("INVALID_DIRECTION");
    error.code = "INVALID_DIRECTION";
    throw error;
  }

  let payload = null;

  await updateStore((state) => {
    const featuredMemories = [...state.galleryMemories]
      .filter((memory) => memory.featured)
      .sort(compareGalleryMemories);
    const currentIndex = featuredMemories.findIndex((memory) => memory.id === memoryId);

    if (currentIndex === -1) {
      const error = new Error("MEMORY_NOT_FOUND");
      error.code = "MEMORY_NOT_FOUND";
      throw error;
    }

    const swapIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;

    if (swapIndex < 0 || swapIndex >= featuredMemories.length) {
      payload = {
        memory: featuredMemories[currentIndex],
      };
      return state;
    }

    const reorderedFeatured = [...featuredMemories];
    [reorderedFeatured[currentIndex], reorderedFeatured[swapIndex]] = [
      reorderedFeatured[swapIndex],
      reorderedFeatured[currentIndex],
    ];

    const orderMap = new Map(
      reorderedFeatured.map((memory, index) => [memory.id, index + 1]),
    );
    const galleryMemories = state.galleryMemories.map((memory) =>
      memory.featured
        ? {
            ...memory,
            featuredOrder: orderMap.get(memory.id) ?? memory.featuredOrder ?? null,
          }
        : memory,
    );
    const rebalancedGalleryMemories = rebalanceFeaturedOrders(galleryMemories);
    const galleryMemoryMap = new Map(
      rebalancedGalleryMemories.map((memory) => [memory.id, memory]),
    );

    payload = {
      memory: galleryMemoryMap.get(memoryId),
    };

    return {
      ...state,
      galleryMemories: rebalancedGalleryMemories,
      interviewSessions: syncSessionMemories(state, galleryMemoryMap),
    };
  });

  return payload;
}
