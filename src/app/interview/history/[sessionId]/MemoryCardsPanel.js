"use client";

import { useMemo, useState } from "react";
import { LoaderCircle, Sparkles, Star } from "lucide-react";
import { updateGalleryMemory } from "@/lib/api";
import styles from "./page.module.css";

export default function MemoryCardsPanel({ initialMemories }) {
  const [memories, setMemories] = useState(initialMemories);
  const [pendingMemoryId, setPendingMemoryId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const featuredCount = useMemo(
    () => memories.filter((memory) => memory.featured).length,
    [memories],
  );

  const handleToggleFeatured = async (memory) => {
    setPendingMemoryId(memory.id);
    setErrorMessage("");

    try {
      const data = await updateGalleryMemory(memory.id, {
        featured: !memory.featured,
      });

      setMemories((currentMemories) =>
        currentMemories.map((currentMemory) =>
          currentMemory.id === memory.id ? data.memory : currentMemory,
        ),
      );
    } catch (error) {
      setErrorMessage(error.message || "更新精选状态失败。");
    } finally {
      setPendingMemoryId("");
    }
  };

  if (memories.length === 0) {
    return (
      <div className={styles.emptyCard}>
        <p className={styles.emptyTitle}>还没有回忆卡片</p>
        <p className={styles.emptyBody}>
          继续提问和追问后，系统会从用户发言里抽取更完整的人生片段。
        </p>
      </div>
    );
  }

  return (
    <>
      <p className={styles.sectionMeta}>
        已沉淀 {memories.length} 条，其中精选 {featuredCount} 条
      </p>
      {errorMessage ? (
        <p className={`${styles.panelFeedback} ${styles.panelError}`}>{errorMessage}</p>
      ) : null}
      <div className={styles.memoryList}>
        {memories.map((memory) => (
          <article key={memory.id} className={styles.memoryCard}>
            <div className={styles.memoryHead}>
              <p className={styles.memoryDate}>{memory.date}</p>
              {memory.featured ? (
                <span className={styles.featuredBadge}>
                  <Sparkles size={14} />
                  <span>展馆精选</span>
                </span>
              ) : null}
            </div>
            <h3 className={styles.memoryTitle}>{memory.title}</h3>
            <p className={styles.memoryStory}>{memory.story}</p>
            <div className={styles.tagRow}>
              {(memory.tags || []).map((tag) => (
                <span key={tag} className={styles.tag}>
                  {tag}
                </span>
              ))}
            </div>
            <div className={styles.memoryActions}>
              <button
                type="button"
                className={`${styles.memoryActionButton} ${
                  memory.featured ? styles.memoryActionActive : ""
                }`}
                onClick={() => handleToggleFeatured(memory)}
                disabled={pendingMemoryId === memory.id}
              >
                {pendingMemoryId === memory.id ? (
                  <LoaderCircle size={16} className={styles.spinIcon} />
                ) : (
                  <Star size={16} />
                )}
                <span>{memory.featured ? "取消精选" : "加入精选"}</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
