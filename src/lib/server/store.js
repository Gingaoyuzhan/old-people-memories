import { promises as fs } from "fs";
import path from "path";
import gallerySeed from "@/data/gallery-seed.json";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "runtime-store.json");

let writeQueue = Promise.resolve();

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeMemory(memory = {}) {
  return {
    ...memory,
    featured: Boolean(memory.featured),
    featuredOrder: null,
  };
}

function toFeaturedOrder(memory) {
  const value = Number.parseInt(memory.featuredOrder, 10);
  return Number.isNaN(value) ? null : value;
}

function normalizeGalleryMemories(memories = []) {
  const baseMemories = memories.map((memory) => normalizeMemory(memory));
  const featuredIdsInOrder = [...baseMemories]
    .filter((memory) => memory.featured)
    .sort((left, right) => {
      const leftOrder = toFeaturedOrder(left);
      const rightOrder = toFeaturedOrder(right);

      if (leftOrder !== null && rightOrder !== null && leftOrder !== rightOrder) {
        return leftOrder - rightOrder;
      }

      if (leftOrder !== null || rightOrder !== null) {
        return leftOrder === null ? 1 : -1;
      }

      return 0;
    })
    .map((memory) => memory.id);

  const orderMap = new Map(
    featuredIdsInOrder.map((memoryId, index) => [memoryId, index + 1]),
  );

  return baseMemories.map((memory) => ({
    ...memory,
    featuredOrder: memory.featured ? orderMap.get(memory.id) ?? null : null,
  }));
}

function buildInitialState() {
  return {
    galleryMemories: normalizeGalleryMemories(clone(gallerySeed)),
    interviewSessions: [],
  };
}

function normalizeState(state = {}) {
  const galleryMemories =
    Array.isArray(state.galleryMemories) && state.galleryMemories.length > 0
      ? normalizeGalleryMemories(state.galleryMemories)
      : normalizeGalleryMemories(clone(gallerySeed));
  const galleryMemoryMap = new Map(
    galleryMemories.map((memory) => [memory.id, memory]),
  );

  return {
    galleryMemories,
    interviewSessions: Array.isArray(state.interviewSessions)
      ? state.interviewSessions.map((session) => ({
          ...session,
          extractedMemories: Array.isArray(session.extractedMemories)
            ? session.extractedMemories.map((memory) => {
                const normalizedMemory = normalizeMemory(memory);
                const syncedMemory = galleryMemoryMap.get(normalizedMemory.id);

                return syncedMemory
                  ? {
                      ...normalizedMemory,
                      featured: syncedMemory.featured,
                      featuredOrder: syncedMemory.featuredOrder,
                    }
                  : {
                      ...normalizedMemory,
                      featuredOrder: normalizedMemory.featured ? 1 : null,
                    };
              })
            : [],
        }))
      : [],
  };
}

async function ensureStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    await fs.access(STORE_FILE);
  } catch {
    await fs.writeFile(
      STORE_FILE,
      JSON.stringify(buildInitialState(), null, 2),
      "utf8",
    );
  }
}

export async function readStore() {
  await ensureStore();

  const raw = await fs.readFile(STORE_FILE, "utf8");
  const parsed = JSON.parse(raw);
  return normalizeState(parsed);
}

export async function writeStore(state) {
  const normalized = normalizeState(state);

  await fs.writeFile(
    STORE_FILE,
    `${JSON.stringify(normalized, null, 2)}\n`,
    "utf8",
  );

  return normalized;
}

export async function updateStore(updater) {
  const runUpdate = async () => {
    const current = await readStore();
    const next = await updater(current);
    return writeStore(next ?? current);
  };

  writeQueue = writeQueue.then(runUpdate, runUpdate);
  return writeQueue;
}

export { STORE_FILE };
