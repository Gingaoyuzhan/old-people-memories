"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Mic,
  Image as ImageIcon,
  History,
  Sparkles,
  BookOpen,
  Heart,
  ChevronRight,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import styles from "./page.module.css";

/* ——————————————————————————————————————
   Canvas 粒子动画背景
   —————————————————————————————————————— */
function ParticleCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let animationId;
    let particles = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const createParticles = () => {
      particles = [];
      const count = Math.min(Math.floor(window.innerWidth * 0.06), 80);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          size: Math.random() * 2.5 + 0.5,
          speedX: (Math.random() - 0.5) * 0.3,
          speedY: (Math.random() - 0.5) * 0.2 - 0.1,
          opacity: Math.random() * 0.5 + 0.1,
          hue: Math.random() > 0.7 ? 280 : 38, // 紫色或金色
        });
      }
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.speedX;
        p.y += p.speedY;

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle =
          p.hue === 38
            ? `rgba(220, 165, 76, ${p.opacity})`
            : `rgba(139, 108, 193, ${p.opacity * 0.7})`;
        ctx.fill();

        // 光晕效果
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2);
        ctx.fillStyle =
          p.hue === 38
            ? `rgba(220, 165, 76, ${p.opacity * 0.08})`
            : `rgba(139, 108, 193, ${p.opacity * 0.05})`;
        ctx.fill();
      }

      animationId = requestAnimationFrame(animate);
    };

    resize();
    createParticles();
    animate();

    window.addEventListener("resize", () => {
      resize();
      createParticles();
    });

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.particleCanvas} />;
}

/* ——————————————————————————————————————
   打字机效果 Hook
   —————————————————————————————————————— */
function useTypewriter(text, speed = 150, delay = 600) {
  const [displayed, setDisplayed] = useState("");
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    let index = 0;
    let timer;

    const startTyping = () => {
      timer = setInterval(() => {
        if (index < text.length) {
          setDisplayed(text.slice(0, index + 1));
          index++;
        } else {
          clearInterval(timer);
          setIsDone(true);
        }
      }, speed);
    };

    const delayTimer = setTimeout(startTyping, delay);

    return () => {
      clearTimeout(delayTimer);
      clearInterval(timer);
    };
  }, [text, speed, delay]);

  return { displayed, isDone };
}

/* ——————————————————————————————————————
   功能特性数据
   —————————————————————————————————————— */
const FEATURES = [
  {
    icon: Mic,
    title: "AI 共情采访",
    desc: "基于自然语言处理的心流对话，在闲话家常中不知不觉地提取长辈那些尘封的珍贵回忆要素。",
    gradient: "linear-gradient(135deg, rgba(220, 165, 76, 0.15), rgba(220, 165, 76, 0.03))",
  },
  {
    icon: ImageIcon,
    title: "3D 时光画廊",
    desc: "老照片不再沉睡于抽屉底，深空宇宙级的三维数字展馆，为记忆相片注入跨越维度的生命力与光影。",
    gradient: "linear-gradient(135deg, rgba(139, 108, 193, 0.15), rgba(139, 108, 193, 0.03))",
  },
  {
    icon: BookOpen,
    title: "多模态实体留存",
    desc: "提炼万字传记，数字馆线上永久呈现，亦支持高精度排版导出实体画册，让家训薪火相传。",
    gradient: "linear-gradient(135deg, rgba(196, 138, 90, 0.15), rgba(196, 138, 90, 0.03))",
  },
];

/* ——————————————————————————————————————
   首页组件
   —————————————————————————————————————— */
export default function Home() {
  const { displayed: titleText, isDone: titleDone } = useTypewriter("时光引擎", 180, 800);
  const [visibleCards, setVisibleCards] = useState([]);
  const featureRefs = useRef([]);

  // Intersection Observer：功能卡片交错入场
  useEffect(() => {
    const observers = [];

    featureRefs.current.forEach((ref, index) => {
      if (!ref) return;

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setTimeout(() => {
              setVisibleCards((prev) =>
                prev.includes(index) ? prev : [...prev, index]
              );
            }, index * 150);
            observer.disconnect();
          }
        },
        { threshold: 0.2 }
      );

      observer.observe(ref);
      observers.push(observer);
    });

    return () => observers.forEach((o) => o.disconnect());
  }, []);

  return (
    <>
      <Navbar />
      <main className={styles.main}>
        {/* 多层背景系统 */}
        <ParticleCanvas />
        <div className={styles.nostalgicBg} />
        <div className={styles.filmGrain} />
        <div className={styles.ambientGlow1} />
        <div className={styles.ambientGlow2} />
        <div className={styles.ambientGlow3} />

        <div className={styles.content}>
          {/* Hero 区域 */}
          <header className={styles.heroSection}>
            <div className={styles.badge}>
              <Sparkles size={14} className={styles.badgeIcon} />
              <span>新一代 AI 数字传记家</span>
            </div>

            <h1 className={styles.title}>
              <span className={styles.titleCN}>
                {titleText}
                {!titleDone && <span className={styles.cursor}>|</span>}
              </span>
              <span
                className={`${styles.titleEN} ${titleDone ? styles.titleENVisible : ""}`}
              >
                TimeScape
              </span>
            </h1>

            <p className={styles.subtitle}>
              让岁月不仅被记忆，更能被看见。
              <br />
              为长辈打造触手可及的沉浸式多模态数字家史馆。
            </p>

            <div className={styles.buttonContainer}>
              <Link href="/interview" className={styles.primaryButton}>
                <Mic className={styles.btnIcon} size={20} />
                <span>开始智能访谈</span>
                <ChevronRight size={18} className={styles.btnArrow} />
              </Link>
              <div className={styles.secondaryActions}>
                <Link href="/interview/history" className={styles.secondaryButton}>
                  <History className={styles.btnIcon} size={17} />
                  <span>历史手稿</span>
                </Link>
                <Link href="/gallery" className={styles.secondaryButton}>
                  <ImageIcon className={styles.btnIcon} size={17} />
                  <span>3D 沉浸展馆</span>
                </Link>
              </div>
            </div>
          </header>

          {/* 功能特性区域 */}
          <section className={styles.featuresSection}>
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              const isVisible = visibleCards.includes(index);
              return (
                <div
                  key={feature.title}
                  ref={(el) => {
                    featureRefs.current[index] = el;
                  }}
                  className={`${styles.featureCard} ${isVisible ? styles.featureVisible : ""}`}
                  style={{ "--card-gradient": feature.gradient }}
                >
                  <div className={styles.featureIconWrapper}>
                    <Icon className={styles.featureIcon} />
                  </div>
                  <h3 className={styles.featureTitle}>{feature.title}</h3>
                  <p className={styles.featureDesc}>{feature.desc}</p>
                  <div className={styles.featureShine} />
                </div>
              );
            })}
          </section>

          {/* 底部 */}
          <footer className={styles.footer}>
            <Heart size={14} className={styles.footerIcon} />
            <span>让每一个普通人的历史，都被世界温柔以待。</span>
          </footer>
        </div>
      </main>
    </>
  );
}
