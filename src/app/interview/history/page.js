"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowLeft,
  Clock3,
  MessageSquareText,
  Mic,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  fetchInterviewSessions,
  removeInterviewSession,
  updateInterviewSessionStatus,
} from "@/lib/api";
import Navbar from "@/components/Navbar";
import styles from "./page.module.css";

const SESSION_STORAGE_KEY = "timescape.currentInterviewSessionId";

function formatDateTime(value) {
  if (!value) {
    return "暂无时间";
  }

  const date = new Date(value);

  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function buildExcerpt(text) {
  if (!text) {
    return "这段访谈还没有新的内容。";
  }

  return text.length > 80 ? `${text.slice(0, 80)}...` : text;
}

export default function InterviewHistoryPage() {
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [pendingSessionId, setPendingSessionId] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadSessions() {
      try {
        const data = await fetchInterviewSessions();

        if (!isMounted) {
          return;
        }

        setSessions(data.sessions || []);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setErrorMessage(error.message || "读取历史访谈失败。");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadSessions();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredSessions = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return sessions
      .filter((session) => {
        if (statusFilter !== "all" && session.status !== statusFilter) {
          return false;
        }

        if (!keyword) {
          return true;
        }

        const haystack = [
          session.latestExcerpt,
          session.openingLine,
          session.id,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return haystack.includes(keyword);
      })
      .sort(
        (left, right) =>
          new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
      );
  }, [searchTerm, sessions, statusFilter]);

  const summary = useMemo(() => {
    const totalTurns = filteredSessions.reduce(
      (sum, session) => sum + session.turnCount,
      0,
    );
    const totalMemories = filteredSessions.reduce(
      (sum, session) => sum + session.extractedMemoriesCount,
      0,
    );

    return {
      sessionCount: filteredSessions.length,
      totalTurns,
      totalMemories,
    };
  }, [filteredSessions]);

  const handleStatusChange = async (sessionId, nextStatus) => {
    setPendingSessionId(sessionId);
    setErrorMessage("");

    try {
      const data = await updateInterviewSessionStatus(sessionId, nextStatus);
      setSessions((currentSessions) =>
        currentSessions.map((session) =>
          session.id === sessionId
            ? {
                ...session,
                status: data.session.status,
                updatedAt: data.session.updatedAt,
              }
            : session,
        ),
      );
    } catch (error) {
      setErrorMessage(error.message || "更新会话状态失败。");
    } finally {
      setPendingSessionId("");
    }
  };

  const handleDelete = async (sessionId) => {
    if (!window.confirm("删除后会一并移除该会话的录音和抽取回忆，确定继续吗？")) {
      return;
    }

    setPendingSessionId(sessionId);
    setErrorMessage("");

    try {
      await removeInterviewSession(sessionId);
      setSessions((currentSessions) =>
        currentSessions.filter((session) => session.id !== sessionId),
      );

      if (window.localStorage.getItem(SESSION_STORAGE_KEY) === sessionId) {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch (error) {
      setErrorMessage(error.message || "删除访谈失败。");
    } finally {
      setPendingSessionId("");
    }
  };

  return (
    <>
    <Navbar />
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link href="/" className={styles.backButton}>
            <ArrowLeft size={18} />
            <span>返回主页</span>
          </Link>
          <Link href="/interview" className={styles.primaryAction}>
            <Mic size={18} />
            <span>开始新访谈</span>
          </Link>
        </header>

        <section className={styles.hero}>
          <p className={styles.kicker}>Interview Archive</p>
          <h1 className={styles.title}>历史访谈</h1>
          <p className={styles.subtitle}>
            回到任意一段访谈继续追问，也可以快速查看已经沉淀出的回忆数量和录音数量。
          </p>
        </section>

        <section className={styles.summaryGrid}>
          <article className={styles.summaryCard}>
            <Clock3 className={styles.summaryIcon} />
            <p className={styles.summaryLabel}>访谈会话</p>
            <p className={styles.summaryValue}>{summary.sessionCount}</p>
          </article>
          <article className={styles.summaryCard}>
            <MessageSquareText className={styles.summaryIcon} />
            <p className={styles.summaryLabel}>累计消息</p>
            <p className={styles.summaryValue}>{summary.totalTurns}</p>
          </article>
          <article className={styles.summaryCard}>
            <Sparkles className={styles.summaryIcon} />
            <p className={styles.summaryLabel}>沉淀回忆</p>
            <p className={styles.summaryValue}>{summary.totalMemories}</p>
          </article>
        </section>

        <section className={styles.listSection}>
          <div className={styles.toolbar}>
            <label className={styles.searchBox}>
              <Search size={16} className={styles.searchIcon} />
              <input
                className={styles.searchInput}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="搜索会话内容或 ID"
              />
            </label>

            <div className={styles.filterGroup}>
              <button
                type="button"
                className={`${styles.filterChip} ${
                  statusFilter === "all" ? styles.filterChipActive : ""
                }`}
                onClick={() => setStatusFilter("all")}
              >
                全部
              </button>
              <button
                type="button"
                className={`${styles.filterChip} ${
                  statusFilter === "active" ? styles.filterChipActive : ""
                }`}
                onClick={() => setStatusFilter("active")}
              >
                进行中
              </button>
              <button
                type="button"
                className={`${styles.filterChip} ${
                  statusFilter === "archived" ? styles.filterChipActive : ""
                }`}
                onClick={() => setStatusFilter("archived")}
              >
                已归档
              </button>
            </div>
          </div>

          {isLoading ? (
            <p className={styles.stateText}>正在载入历史访谈...</p>
          ) : errorMessage ? (
            <p className={`${styles.stateText} ${styles.errorText}`}>{errorMessage}</p>
          ) : filteredSessions.length === 0 ? (
            <div className={styles.emptyCard}>
              <p className={styles.emptyTitle}>
                {sessions.length === 0 ? "还没有历史访谈" : "没有匹配的访谈"}
              </p>
              <p className={styles.emptyBody}>
                {sessions.length === 0
                  ? "从一段新的回忆访谈开始，系统会自动沉淀会话、录音和回忆摘要。"
                  : "可以尝试切换筛选条件，或者换一个关键词继续查找。"}
              </p>
            </div>
          ) : (
            <div className={styles.sessionList}>
              {filteredSessions.map((session, index) => (
                <article key={session.id} className={styles.sessionCard}>
                  <div className={styles.sessionTop}>
                    <div>
                      <p className={styles.sessionIndex}>访谈 {index + 1}</p>
                      <h2 className={styles.sessionTitle}>
                        {buildExcerpt(session.latestExcerpt || session.openingLine)}
                      </h2>
                    </div>
                    <span className={styles.sessionDate}>
                      {formatDateTime(session.updatedAt)}
                    </span>
                  </div>

                  <div className={styles.badgeRow}>
                    <span
                      className={`${styles.badge} ${
                        session.status === "archived" ? styles.archivedBadge : ""
                      }`}
                    >
                      {session.status === "archived" ? "已归档" : "进行中"}
                    </span>
                    <span className={styles.badge}>
                      {session.userTurnCount} 次发言
                    </span>
                    <span className={styles.badge}>
                      {session.audioCount} 段音频
                    </span>
                    <span className={styles.badge}>
                      {session.extractedMemoriesCount} 条回忆
                    </span>
                  </div>

                  <p className={styles.sessionExcerpt}>
                    {buildExcerpt(session.latestExcerpt || session.openingLine)}
                  </p>

                  <div className={styles.cardActions}>
                    <Link
                      href={`/interview/history/${encodeURIComponent(session.id)}`}
                      className={styles.detailButton}
                    >
                      查看详情
                    </Link>
                    <Link
                      href={`/interview?session=${encodeURIComponent(session.id)}`}
                      className={styles.resumeButton}
                    >
                      继续这段访谈
                    </Link>
                    <button
                      type="button"
                      className={styles.ghostAction}
                      onClick={() =>
                        handleStatusChange(
                          session.id,
                          session.status === "archived" ? "active" : "archived",
                        )
                      }
                      disabled={pendingSessionId === session.id}
                    >
                      {session.status === "archived" ? (
                        <RotateCcw size={16} />
                      ) : (
                        <Archive size={16} />
                      )}
                      <span>
                        {session.status === "archived" ? "恢复" : "归档"}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.ghostAction} ${styles.dangerAction}`}
                      onClick={() => handleDelete(session.id)}
                      disabled={pendingSessionId === session.id}
                    >
                      <Trash2 size={16} />
                      <span>删除</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
    </>
  );
}
