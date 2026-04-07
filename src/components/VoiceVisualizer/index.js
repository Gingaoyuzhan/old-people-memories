"use client";

import { useEffect, useRef } from "react";
import styles from "./styles.module.css";

export default function VoiceVisualizer({ state = "idle", mediaStream = null }) {
  // className 根据状态动态添加
  const containerClass = `${styles.container} ${styles[state] || styles.idle}`;
  const orbRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);

  useEffect(() => {
    const orbElement = orbRef.current;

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

        const renderFrame = () => {
          if (!isSubscribed) {
            return;
          }

          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const average = sum / dataArray.length;

          const volumeObj = average / 50;
          const clampedVol = Math.min(Math.max(volumeObj, 0), 1);
          const scale = 0.95 + clampedVol * 0.25;
          const shadowIntensity = 20 + clampedVol * 40;

          if (orbElement) {
            orbElement.style.transform = `scale(${scale})`;
            orbElement.style.boxShadow = `0 0 ${shadowIntensity}px var(--accent-amber-glow), inset 0 0 20px rgba(0,0,0,0.2)`;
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
          if (!mediaStream) {
            ownedStream = stream;
          }

          if (!isSubscribed) {
            if (ownedStream) {
              ownedStream.getTracks().forEach((track) => track.stop());
            }
            return;
          }

          setupAnalyser(stream);
        })
        .catch((err) => {
          console.error("Microphone access denied:", err);
        });

      return () => {
        isSubscribed = false;
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
          audioContextRef.current.close();
        }
        if (ownedStream) {
          ownedStream.getTracks().forEach((track) => track.stop());
        }
        if (orbElement) {
           orbElement.style.transform = '';
           orbElement.style.boxShadow = '';
        }
      };
    } else {
      // Clear manual inline styles if state changes to speaking or idle
      if (orbElement) {
          orbElement.style.transform = '';
          orbElement.style.boxShadow = '';
      }
    }
  }, [mediaStream, state]);

  return (
    <div className={containerClass}>
      <div className={styles.orb} ref={orbRef}></div>
    </div>
  );
}
