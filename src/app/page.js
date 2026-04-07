"use client";

import Link from "next/link";
import { Mic, Image as ImageIcon, History, Sparkles, BookOpen, Heart } from "lucide-react";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      {/* Nostalgic Memory Background */}
      <div className={styles.nostalgicBg}></div>
      <div className={styles.filmGrain}></div>

      {/* Decorative Background Elements */}
      <div className={styles.ambientGlow1}></div>
      <div className={styles.ambientGlow2}></div>
      
      <div className={styles.content}>
        <header className={styles.heroSection}>
          <div className={styles.badge}>
            <Sparkles size={14} className={styles.badgeIcon} /> 
            <span>新一代 AI 数字传记家</span>
          </div>
          <h1 className={styles.title}>
            时光引擎 <br/>
            <span className={styles.textHighlight}>TimeScape</span>
          </h1>
          <p className={styles.subtitle}>
            让岁月不仅被记忆，更能被看见。<br />
            为长辈打造触手可及的沉浸式多模态数字家史馆。
          </p>
          
          <div className={styles.buttonContainer}>
            <Link href="/interview" className={styles.primaryButton}>
              <Mic className={styles.icon} />
              <span>开始智能访谈</span>
            </Link>
            <div className={styles.secondaryActions}>
              <Link href="/interview/history" className={styles.secondaryButton}>
                <History className={styles.icon} size={18} />
                <span>历史手稿</span>
              </Link>
              <Link href="/gallery" className={styles.secondaryButton}>
                <ImageIcon className={styles.icon} size={18} />
                <span>3D 沉浸展馆</span>
              </Link>
            </div>
          </div>
        </header>

        <section className={styles.featuresSection}>
          <div className={styles.featureCard}>
            <div className={styles.featureIconWrapper}>
              <Mic className={styles.featureIcon} />
            </div>
            <h3>AI 共情采访</h3>
            <p>基于自然语言处理的心流对话，在闲话家常中不知不觉地提取长辈那些尘封的珍贵回忆要素。</p>
          </div>
          <div className={styles.featureCard}>
            <div className={styles.featureIconWrapper}>
              <ImageIcon className={styles.featureIcon} />
            </div>
            <h3>3D 时光画廊</h3>
            <p>老照片不再沉睡于抽屉底，深空宇宙级的三维数字展馆，为记忆相片注入跨越维度的生命力与光影。</p>
          </div>
          <div className={styles.featureCard}>
            <div className={styles.featureIconWrapper}>
              <BookOpen className={styles.featureIcon} />
            </div>
            <h3>多模态实体留存</h3>
            <p>提炼万字传记，数字馆线上永久呈现，亦支持高精度排版导出实体画册，让家训薪火相传。</p>
          </div>
        </section>

        <footer className={styles.footer}>
          <Heart size={14} className={styles.footerIcon}/> 
          <span>让每一个普通人的历史，都被世界温柔以待。</span>
        </footer>
      </div>
    </main>
  );
}
