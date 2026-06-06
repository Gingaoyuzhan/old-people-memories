"use client";

import { useEffect, useRef } from "react";
import styles from "./styles.module.css";

/**
 * 升级版对话转录组件
 * 增强的气泡样式、角色标识、入场动画
 */
export default function TranscriptBox({ messages }) {
  const boxRef = useRef(null);

  // 新消息自动平滑滚动到底部
  useEffect(() => {
    if (boxRef.current) {
      boxRef.current.scrollTo({
        top: boxRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages]);

  return (
    <div className={styles.box} ref={boxRef}>
      {messages.map((msg, idx) => (
        <div
          key={msg.id || idx}
          className={`${styles.message} ${styles[msg.role]}`}
          style={{ animationDelay: `${Math.min(idx * 0.05, 0.3)}s` }}
        >
          {/* 角色标识 */}
          <div className={styles.roleTag}>
            {msg.role === "ai" ? (
              <>
                <span className={styles.roleIcon}>✦</span>
                <span>时光引擎</span>
              </>
            ) : (
              <span>我的讲述</span>
            )}
          </div>

          {/* 消息内容 */}
          <p className={styles.messageText}>{msg.content}</p>
        </div>
      ))}

      {messages.length === 0 && (
        <div className={styles.emptyState}>
          <p>等待对话开始…</p>
        </div>
      )}
    </div>
  );
}
