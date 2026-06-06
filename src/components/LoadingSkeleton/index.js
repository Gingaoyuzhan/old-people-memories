"use client";

import styles from "./styles.module.css";

/**
 * 通用骨架屏加载组件
 * @param {"card" | "list" | "text" | "hero"} variant - 骨架屏变体
 * @param {number} count - 重复数量
 */
export default function LoadingSkeleton({ variant = "card", count = 3 }) {
  const items = Array.from({ length: count }, (_, i) => i);

  if (variant === "hero") {
    return (
      <div className={styles.heroSkeleton}>
        <div className={`${styles.bone} ${styles.badge}`} />
        <div className={`${styles.bone} ${styles.titleLg}`} />
        <div className={`${styles.bone} ${styles.titleMd}`} />
        <div className={`${styles.bone} ${styles.subtitle}`} />
        <div className={`${styles.bone} ${styles.button}`} />
      </div>
    );
  }

  if (variant === "text") {
    return (
      <div className={styles.textSkeleton}>
        {items.map((i) => (
          <div
            key={i}
            className={`${styles.bone} ${styles.textLine}`}
            style={{ width: `${70 + Math.random() * 30}%` }}
          />
        ))}
      </div>
    );
  }

  if (variant === "list") {
    return (
      <div className={styles.listSkeleton}>
        {items.map((i) => (
          <div key={i} className={styles.listItem}>
            <div className={`${styles.bone} ${styles.listAvatar}`} />
            <div className={styles.listText}>
              <div className={`${styles.bone} ${styles.listTitle}`} />
              <div className={`${styles.bone} ${styles.listSub}`} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // card 变体（默认）
  return (
    <div className={styles.cardGrid}>
      {items.map((i) => (
        <div key={i} className={styles.cardSkeleton}>
          <div className={`${styles.bone} ${styles.cardIcon}`} />
          <div className={`${styles.bone} ${styles.cardTitle}`} />
          <div className={`${styles.bone} ${styles.cardBody}`} />
          <div className={`${styles.bone} ${styles.cardBody} ${styles.short}`} />
        </div>
      ))}
    </div>
  );
}
