"use client";

import { useEffect, useRef } from "react";
import styles from "./styles.module.css";

export default function TranscriptBox({ messages }) {
  const boxRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (boxRef.current) {
      boxRef.current.scrollTop = boxRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className={styles.box} ref={boxRef}>
      {messages.map((msg, idx) => (
        <div key={idx} className={`${styles.message} ${styles[msg.role]}`}>
          {msg.content}
        </div>
      ))}
    </div>
  );
}
