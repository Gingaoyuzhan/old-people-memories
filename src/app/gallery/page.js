"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Gallery3D from "@/components/Gallery3D";
import { fetchGalleryMemories } from "@/lib/api";
import styles from "./page.module.css";

function buildNarrationText(photo, index, total, isFeaturedTour) {
  const tourLabel = isFeaturedTour ? "精选导览" : "全馆导览";
  const tagsText = photo.tags?.length ? `关键词有${photo.tags.slice(0, 3).join("、")}。` : "";

  return `现在进入${tourLabel}第${index + 1}站，共${total}站。${photo.title}。时间是${photo.date}。${photo.story}${tagsText}`;
}

function clampIndex(index, total) {
  if (total <= 0) {
    return 0;
  }

  return Math.min(Math.max(index, 0), total - 1);
}

export default function GalleryPage() {
  const [activePhoto, setActivePhoto] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [featuredCount, setFeaturedCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isTourPlaying, setIsTourPlaying] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const [isNarrationEnabled, setIsNarrationEnabled] = useState(true);
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const [tourMessage, setTourMessage] = useState("");
  const narrationTimerRef = useRef(null);
  const narrationTokenRef = useRef(0);

  useEffect(() => {
    let isMounted = true;

    async function loadGallery() {
      try {
        const data = await fetchGalleryMemories();

        if (!isMounted) {
          return;
        }

        setPhotos(data.items);
        setFeaturedCount(data.featuredCount || 0);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setErrorMessage(error.message);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadGallery();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const hasSpeechSupport =
      "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

    setIsSpeechSupported(hasSpeechSupport);

    if (!hasSpeechSupport) {
      setIsNarrationEnabled(false);
      return undefined;
    }

    const speechSynthesis = window.speechSynthesis;
    const handleVoicesChanged = () => {
      setIsSpeechSupported(true);
    };

    speechSynthesis.onvoiceschanged = handleVoicesChanged;

    return () => {
      speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  useEffect(() => {
    return () => {
      narrationTokenRef.current += 1;

      if (narrationTimerRef.current) {
        window.clearTimeout(narrationTimerRef.current);
      }

      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const hasFeaturedTour = photos.some((photo) => photo.featured);
  const tourPhotos = hasFeaturedTour ? photos.filter((photo) => photo.featured) : photos;
  const featuredPhotos = photos.filter((photo) => photo.featured).slice(0, 4);
  const activeTourIndex = activePhoto
    ? tourPhotos.findIndex((photo) => photo.id === activePhoto.id)
    : -1;
  const currentTourIndex = activeTourIndex >= 0 ? activeTourIndex : clampIndex(tourIndex, tourPhotos.length);
  const currentTourPhoto = tourPhotos[currentTourIndex] || null;
  const tourTitle = hasFeaturedTour ? "精选导览" : "全馆导览";

  useEffect(() => {
    if (!photos.length) {
      setIsTourPlaying(false);
      setTourIndex(0);
      setTourMessage("");
      return;
    }

    setTourIndex((currentIndex) => clampIndex(currentIndex, tourPhotos.length));

    if (activePhoto && !photos.some((photo) => photo.id === activePhoto.id)) {
      setActivePhoto(null);
    }
  }, [activePhoto, photos, tourPhotos.length]);

  useEffect(() => {
    const queuePhotos = photos.some((photo) => photo.featured)
      ? photos.filter((photo) => photo.featured)
      : photos;

    if (!isTourPlaying || !queuePhotos.length) {
      return undefined;
    }

    const queuedPhoto = queuePhotos[clampIndex(tourIndex, queuePhotos.length)] || queuePhotos[0];

    if (!queuedPhoto) {
      return undefined;
    }

    if (!activePhoto || activePhoto.id !== queuedPhoto.id) {
      setActivePhoto(queuedPhoto);
    }

    if (typeof window === "undefined") {
      return undefined;
    }

    const speechSynthesis = "speechSynthesis" in window ? window.speechSynthesis : null;
    const token = narrationTokenRef.current + 1;
    narrationTokenRef.current = token;

    const clearNarrationTimer = () => {
      if (narrationTimerRef.current) {
        window.clearTimeout(narrationTimerRef.current);
        narrationTimerRef.current = null;
      }
    };

    const scheduleNextStop = (delayMs) => {
      clearNarrationTimer();
      narrationTimerRef.current = window.setTimeout(() => {
        if (narrationTokenRef.current !== token) {
          return;
        }

        if (tourIndex >= queuePhotos.length - 1) {
          setIsTourPlaying(false);
          setTourMessage(`导览结束，已停在“${queuedPhoto.title}”。`);
          return;
        }

        setTourIndex(tourIndex + 1);
      }, delayMs);
    };

    if (!isNarrationEnabled || !isSpeechSupported || !speechSynthesis) {
      setTourMessage(`导览中：第 ${tourIndex + 1} 站 ${queuedPhoto.title}`);
      scheduleNextStop(5200);

      return () => {
        clearNarrationTimer();
      };
    }

    speechSynthesis.cancel();

    const utterance = new window.SpeechSynthesisUtterance(
      buildNarrationText(queuedPhoto, tourIndex, queuePhotos.length, hasFeaturedTour),
    );
    const voices = speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((voice) => voice.lang?.toLowerCase().startsWith("zh")) || voices[0];

    if (preferredVoice) {
      utterance.voice = preferredVoice;
      utterance.lang = preferredVoice.lang;
    } else {
      utterance.lang = "zh-CN";
    }

    utterance.rate = 0.94;
    utterance.pitch = 1.02;
    utterance.onend = () => {
      if (narrationTokenRef.current !== token) {
        return;
      }

      scheduleNextStop(1200);
    };
    utterance.onerror = () => {
      if (narrationTokenRef.current !== token) {
        return;
      }

      scheduleNextStop(4200);
    };

    setTourMessage(`旁白中：第 ${tourIndex + 1} 站 ${queuedPhoto.title}`);
    speechSynthesis.speak(utterance);

    return () => {
      clearNarrationTimer();
      speechSynthesis.cancel();
    };
  }, [
    activePhoto,
    hasFeaturedTour,
    isNarrationEnabled,
    isSpeechSupported,
    isTourPlaying,
    photos,
    tourIndex,
  ]);

  function stopTourPlayback(resetMessage = true) {
    narrationTokenRef.current += 1;

    if (narrationTimerRef.current) {
      window.clearTimeout(narrationTimerRef.current);
      narrationTimerRef.current = null;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    if (resetMessage) {
      setTourMessage("");
    }
  }

  function focusPhoto(photo, { stopTour = true } = {}) {
    if (stopTour) {
      setIsTourPlaying(false);
      stopTourPlayback();
    }

    setActivePhoto(photo);

    const nextIndex = tourPhotos.findIndex((item) => item.id === photo.id);

    if (nextIndex >= 0) {
      setTourIndex(nextIndex);
    }
  }

  function handleStartTour() {
    if (!tourPhotos.length) {
      return;
    }

    stopTourPlayback(false);

    const preferredIndex = activePhoto
      ? tourPhotos.findIndex((photo) => photo.id === activePhoto.id)
      : -1;
    const nextIndex =
      preferredIndex >= 0 ? preferredIndex : clampIndex(tourIndex, tourPhotos.length);

    setTourIndex(nextIndex);
    setActivePhoto(tourPhotos[nextIndex]);
    setIsTourPlaying(true);
    setTourMessage(`准备开始${tourTitle}。`);
  }

  function handlePauseTour() {
    setIsTourPlaying(false);
    stopTourPlayback();
  }

  function handleTourStep(direction) {
    if (!tourPhotos.length) {
      return;
    }

    const baseIndex = activeTourIndex >= 0 ? activeTourIndex : tourIndex;
    const nextIndex = clampIndex(baseIndex + direction, tourPhotos.length);

    if (nextIndex === tourIndex && activeTourIndex === nextIndex) {
      return;
    }

    stopTourPlayback(false);
    setTourIndex(nextIndex);
    setActivePhoto(tourPhotos[nextIndex]);
  }

  function handleResetView() {
    setIsTourPlaying(false);
    stopTourPlayback();
    setActivePhoto(null);
  }

  function handleNarrationToggle() {
    if (!isSpeechSupported) {
      return;
    }

    stopTourPlayback(false);
    setIsNarrationEnabled((currentValue) => !currentValue);
  }

  const guideText = errorMessage
    ? `[展馆加载失败：${errorMessage}]`
    : isLoading
      ? "[正在装载人生展馆...]"
      : isTourPlaying && currentTourPhoto
        ? `[${tourTitle}进行中：第 ${currentTourIndex + 1} 站 ${currentTourPhoto.title}]`
        : featuredCount > 0
          ? `[当前有 ${featuredCount} 条展馆精选，可开始数字导览，或拖拽环顾四周自由浏览]`
          : "[暂无精选，导览会按全馆顺序播放]";

  return (
    <>
    <Navbar />
    <div className={styles.container}>
      {/* 导览进度条 */}
      {isTourPlaying && tourPhotos.length > 0 && (
        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{ width: `${((currentTourIndex + 1) / tourPhotos.length) * 100}%` }}
          />
        </div>
      )}
      {/* 2D Overlay Interface */}
      <div className={styles.overlay}>
        <div className={styles.topStack}>
          <div className={styles.headerLayout}>
            <div className={styles.headerActions}>
              <Link href="/" className={styles.backButton}>
                <ArrowLeft size={20} />
                <span>返回</span>
              </Link>
              <Link href="/gallery/featured" className={styles.manageButton}>
                <Sparkles size={16} />
                <span>精选管理</span>
              </Link>
            </div>
            {activePhoto && (
              <button className={styles.resetButton} onClick={handleResetView}>
                返回全览
              </button>
            )}
          </div>

          {photos.length ? (
            <div className={styles.tourPanel}>
              <div className={styles.tourHeader}>
                <div>
                  <p className={styles.tourEyebrow}>数字导览</p>
                  <h2 className={styles.tourTitle}>{tourTitle}</h2>
                </div>
                <div className={styles.tourProgress}>
                  <span>{tourPhotos.length ? `${currentTourIndex + 1}/${tourPhotos.length}` : "0/0"}</span>
                  <small>{hasFeaturedTour ? "按精选顺序播览" : "按全馆顺序播览"}</small>
                </div>
              </div>

              <p className={styles.tourDescription}>
                {currentTourPhoto
                  ? `当前站点：${currentTourPhoto.title}。点击播放后会自动切镜头并朗读这一段家史。`
                  : "点击播放后会自动切镜头并朗读这一段家史。"}
              </p>

              <div className={styles.tourControls}>
                <button
                  type="button"
                  className={styles.tourButton}
                  onClick={() => handleTourStep(-1)}
                  disabled={!tourPhotos.length || currentTourIndex <= 0}
                >
                  <SkipBack size={16} />
                  <span>上一站</span>
                </button>
                {isTourPlaying ? (
                  <button
                    type="button"
                    className={styles.tourButtonPrimary}
                    onClick={handlePauseTour}
                    disabled={!tourPhotos.length}
                  >
                    <Pause size={16} />
                    <span>暂停导览</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className={styles.tourButtonPrimary}
                    onClick={handleStartTour}
                    disabled={!tourPhotos.length}
                  >
                    <Play size={16} />
                    <span>开始导览</span>
                  </button>
                )}
                <button
                  type="button"
                  className={styles.tourButton}
                  onClick={() => handleTourStep(1)}
                  disabled={!tourPhotos.length || currentTourIndex >= tourPhotos.length - 1}
                >
                  <SkipForward size={16} />
                  <span>下一站</span>
                </button>
                <button
                  type="button"
                  className={styles.tourButton}
                  onClick={handleNarrationToggle}
                  disabled={!isSpeechSupported}
                >
                  {isNarrationEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  <span>{isNarrationEnabled ? "旁白开启" : "旁白关闭"}</span>
                </button>
              </div>

              <div className={styles.tourStatusRow}>
                <span className={styles.tourStatus}>
                  {tourMessage || (isSpeechSupported ? "待命中，可随时开始导览。" : "当前浏览器不支持旁白，将改为静音自动导览。")}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {!activePhoto ? (
          <div className={styles.bottomStack}>
            {featuredPhotos.length > 0 ? (
              <div className={styles.featuredPanel}>
                <div className={styles.featuredHeader}>
                  <Sparkles size={16} />
                  <span>展馆精选</span>
                </div>
                <div className={styles.featuredList}>
                  {featuredPhotos.map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      className={styles.featuredChip}
                      onClick={() => focusPhoto(photo)}
                    >
                      {photo.title}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <div className={styles.guide}>{guideText}</div>
          </div>
        ) : (
          <div className={styles.storyBox}>
            {activeTourIndex >= 0 ? (
              <div className={styles.storyTourMeta}>
                <span>{tourTitle}</span>
                <strong>
                  第 {activeTourIndex + 1} 站 / 共 {tourPhotos.length} 站
                </strong>
              </div>
            ) : null}
            {activePhoto.featured ? (
              <div className={styles.storyBadge}>
                <Sparkles size={15} />
                <span>展馆精选</span>
              </div>
            ) : null}
            <h2 className={styles.storyTitle}>{activePhoto.title}</h2>
            <p className={styles.storyDate}>{activePhoto.date}</p>
            <p className={styles.storyText}>{activePhoto.story}</p>
            {activePhoto.tags?.length ? (
              <div className={styles.storyTags}>
                {activePhoto.tags.map((tag) => (
                  <span key={tag} className={styles.storyTag}>
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Fullscreen 3D Canvas */}
      <Gallery3D
        photos={photos}
        activePhoto={activePhoto}
        setActivePhoto={(photo) => {
          if (!photo) {
            handleResetView();
            return;
          }

          focusPhoto(photo);
        }}
      />
    </div>
    </>
  );
}
