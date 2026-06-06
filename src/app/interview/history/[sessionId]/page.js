import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock3, Mic, Sparkles, Volume2 } from "lucide-react";
import { getInterviewSession } from "@/lib/server/interview-service";
import Navbar from "@/components/Navbar";
import MemoryCardsPanel from "./MemoryCardsPanel";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

function formatDateTime(value) {
  if (!value) {
    return "暂无时间";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function buildExcerpt(text) {
  if (!text) {
    return "这段访谈还没有内容。";
  }

  return text.length > 90 ? `${text.slice(0, 90)}...` : text;
}

export default async function InterviewSessionDetailPage({ params }) {
  const { sessionId } = await params;
  const session = await getInterviewSession(sessionId);

  if (!session) {
    notFound();
  }

  const audioCount = session.turns.filter((turn) => Boolean(turn.audio?.url)).length;
  const userTurnCount = session.turns.filter((turn) => turn.role === "user").length;

  return (
    <>
    <Navbar />
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link href="/interview/history" className={styles.backButton}>
            <ArrowLeft size={18} />
            <span>返回历史</span>
          </Link>
          <div className={styles.headerActions}>
            <Link href="/gallery" className={styles.secondaryAction}>
              查看展馆
            </Link>
            <Link
              href={`/interview?session=${encodeURIComponent(session.id)}`}
              className={styles.primaryAction}
            >
              <Mic size={18} />
              <span>继续访谈</span>
            </Link>
          </div>
        </header>

        <section className={styles.hero}>
          <p className={styles.kicker}>Session Detail</p>
          <h1 className={styles.title}>{buildExcerpt(session.turns.at(-1)?.content)}</h1>
          <p className={styles.subtitle}>
            创建于 {formatDateTime(session.createdAt)}，最近更新于 {formatDateTime(session.updatedAt)}。
            这里集中展示整段对话、音频回放和本次访谈沉淀出的回忆卡片。
          </p>
        </section>

        <section className={styles.summaryGrid}>
          <article className={styles.summaryCard}>
            <Clock3 className={styles.summaryIcon} />
            <p className={styles.summaryLabel}>消息总数</p>
            <p className={styles.summaryValue}>{session.turns.length}</p>
          </article>
          <article className={styles.summaryCard}>
            <Volume2 className={styles.summaryIcon} />
            <p className={styles.summaryLabel}>音频回放</p>
            <p className={styles.summaryValue}>{audioCount}</p>
          </article>
          <article className={styles.summaryCard}>
            <Sparkles className={styles.summaryIcon} />
            <p className={styles.summaryLabel}>抽取回忆</p>
            <p className={styles.summaryValue}>{session.extractedMemories.length}</p>
          </article>
        </section>

        <section className={styles.layout}>
          <div className={styles.timelineColumn}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>访谈时间线</h2>
              <p className={styles.sectionMeta}>共 {userTurnCount} 次用户发言</p>
            </div>
            <div className={styles.timelineList}>
              {session.turns.map((turn) => (
                <article
                  key={turn.id}
                  className={`${styles.turnCard} ${
                    turn.role === "user" ? styles.userTurn : styles.aiTurn
                  }`}
                >
                  <div className={styles.turnHeader}>
                    <span className={styles.turnRole}>
                      {turn.role === "user" ? "用户发言" : "AI 追问"}
                    </span>
                    <time className={styles.turnTime}>{formatDateTime(turn.createdAt)}</time>
                  </div>
                  <p className={styles.turnContent}>{turn.content}</p>
                  {turn.audio?.url ? (
                    <audio
                      className={styles.audioPlayer}
                      controls
                      preload="none"
                      src={turn.audio.url}
                    />
                  ) : null}
                </article>
              ))}
            </div>
          </div>

          <aside className={styles.sidebar}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>回忆卡片</h2>
            </div>
            <MemoryCardsPanel initialMemories={session.extractedMemories} />
          </aside>
        </section>
      </div>
    </main>
    </>
  );
}
