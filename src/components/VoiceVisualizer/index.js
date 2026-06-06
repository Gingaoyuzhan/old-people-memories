"use client";

import { useEffect, useRef } from "react";
import styles from "./styles.module.css";

/**
 * 升级版语音可视化组件
 * 中心光球 + 外围频率环 双层结构
 */
export default function VoiceVisualizer({ state = "idle", mediaStream = null }) {
  const containerClass = `${styles.container} ${styles[state] || styles.idle}`;
  const orbRef = useRef(null);
  const barsContainerRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);

  useEffect(() => {
    const orbElement = orbRef.current;
    const barsElement = barsContainerRef.current;

    if (state === "listening") {
      let isSubscribed = true;
      let ownedStream = null;

      const setupAnalyser = (stream) => {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        const context = new AudioContextClass();
        const analyser = context.createAnalyser();

        analyser.fftSize = 256;
        const source = context.createMediaStreamSource(stream);
        source.connect(analyser);

        audioContextRef.current = context;
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const barElements = barsElement ? barsElement.children : [];

        const renderFrame = () => {
          if (!isSubscribed) return;

          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const average = sum / dataArray.length;
          const clampedVol = Math.min(Math.max(average / 50, 0), 1);
          const scale = 0.95 + clampedVol * 0.2;
          const shadowIntensity = 20 + clampedVol * 45;

          // 更新中心光球
          if (orbElement) {
            orbElement.style.transform = `scale(${scale})`;
            orbElement.style.boxShadow = `
              0 0 ${shadowIntensity}px var(--accent-amber-glow),
              0 0 ${shadowIntensity * 2}px rgba(220, 165, 76, 0.1),
              inset 0 0 20px rgba(0,0,0,0.15)
            `;
          }

          // 更新频率柱形
          for (let i = 0; i < barElements.length; i++) {
            const barIndex = Math.floor((i / barElements.length) * (dataArray.length * 0.6));
            const barValue = dataArray[barIndex] || 0;
            const barHeight = 12 + (barValue / 255) * 40;
            barElements[i].style.height = `${barHeight}px`;
            barElements[i].style.opacity = `${0.3 + (barValue / 255) * 0.7}`;
          }

          animationFrameRef.current = requestAnimationFrame(renderFrame);
        };

        renderFrame();
      };

      const acquireStream = mediaStream
        ? Promise.resolve(mediaStream)
        : navigator.mediaDevices.getUserMedia({ audio: true, video: false });

      acquireStream
        .then((stream) => {
          if (!mediaStream) ownedStream = stream;
          if (!isSubscribed) {
            if (ownedStream) ownedStream.getTracks().forEach((t) => t.stop());
            return;
          }
          setupAnalyser(stream);
        })
        .catch((err) => {
          console.error("麦克风访问被拒绝:", err);
        });

      return () => {
        isSubscribed = false;
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        if (audioContextRef.current && audioContextRef.current.state !== "closed") {
          audioContextRef.current.close();
        }
        if (ownedStream) ownedStream.getTracks().forEach((t) => t.stop());
        if (orbElement) {
          orbElement.style.transform = "";
          orbElement.style.boxShadow = "";
        }
      };
    } else {
      // 非 listening 状态清除内联样式
      if (orbElement) {
        orbElement.style.transform = "";
        orbElement.style.boxShadow = "";
      }
      if (barsElement) {
        for (const bar of barsElement.children) {
          bar.style.height = "";
          bar.style.opacity = "";
        }
      }
    }
  }, [mediaStream, state]);

  // 生成频率柱形
  const barCount = 12;
  const bars = Array.from({ length: barCount }, (_, i) => i);

  return (
    <div className={containerClass}>
      {/* 外围脉冲环 */}
      <div className={styles.pulseRing1} />
      <div className={styles.pulseRing2} />
      <div className={styles.pulseRing3} />

      {/* 频率柱形环 */}
      <div className={styles.barsRing} ref={barsContainerRef}>
        {bars.map((i) => (
          <div
            key={i}
            className={styles.bar}
            style={{
              "--bar-angle": `${(i / barCount) * 360}deg`,
              "--bar-delay": `${i * 0.05}s`,
            }}
          />
        ))}
      </div>

      {/* 中心光球 */}
      <div className={styles.orb} ref={orbRef}>
        <div className={styles.orbInner} />
      </div>
    </div>
  );
}
