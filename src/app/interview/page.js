"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mic, ArrowLeft, Square } from "lucide-react";
import Navbar from "@/components/Navbar";
import VoiceVisualizer from "@/components/VoiceVisualizer";
import TranscriptBox from "@/components/TranscriptBox";
import {
  fetchInterviewSession,
  startInterviewSession,
  submitInterviewTurn,
  submitInterviewVoiceTurn,
} from "@/lib/api";
import styles from "./page.module.css";

const SESSION_STORAGE_KEY = "timescape.currentInterviewSessionId";
const EMPTY_CAPABILITIES = {
  storageEnabled: true,
  serverSpeechEnabled: false,
  serverTranscriptionEnabled: false,
};

function getSpeechRecognitionCtor() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function pickRecordingOptions() {
  if (typeof MediaRecorder === "undefined") {
    return null;
  }

  const candidates = [
    { mimeType: "audio/webm;codecs=opus", extension: "webm" },
    { mimeType: "audio/webm", extension: "webm" },
    { mimeType: "audio/mp4", extension: "mp4" },
    { mimeType: "audio/ogg;codecs=opus", extension: "ogg" },
  ];

  const supported = candidates.find((item) =>
    MediaRecorder.isTypeSupported(item.mimeType),
  );

  return supported || { mimeType: "", extension: "webm" };
}

function decodeAudioBase64(base64) {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

function InterviewScreenFallback() {
  return (
    <>
      <Navbar />
      <div className={styles.container}>
        <header className={styles.header}>
          <Link href="/" className={styles.backButton}>
            <ArrowLeft size={20} />
            <span>返回主页</span>
          </Link>
        </header>
        <p className={styles.statusText}>正在载入访谈会话...</p>
      </div>
    </>
  );
}

function InterviewClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const querySessionId = searchParams.get("session")?.trim() || "";
  const [isRecording, setIsRecording] = useState(false);
  const [agentState, setAgentState] = useState("idle"); // idle, listening, speaking
  const [sessionId, setSessionId] = useState("");
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [draftText, setDraftText] = useState("");
  const [activeStream, setActiveStream] = useState(null);
  const [capabilities, setCapabilities] = useState(EMPTY_CAPABILITIES);
  const [browserRecognitionSupported, setBrowserRecognitionSupported] = useState(false);
  const [messages, setMessages] = useState([
    { role: "ai", content: "正在连接回忆访谈服务..." },
  ]);
  const mediaRecorderRef = useRef(null);
  const mediaStopPromiseRef = useRef(Promise.resolve(null));
  const mediaStopResolveRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const recognitionStopPromiseRef = useRef(Promise.resolve(""));
  const recognitionStopResolveRef = useRef(null);
  const transcriptRef = useRef("");
  const replyAudioUrlRef = useRef("");

  useEffect(() => {
    setBrowserRecognitionSupported(Boolean(getSpeechRecognitionCtor()));
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function createFreshSession() {
      const data = await startInterviewSession();

      if (!isMounted) {
        return;
      }

      setSessionId(data.session.id);
      setMessages(data.session.turns);
      setCapabilities(data.capabilities || EMPTY_CAPABILITIES);
      setLiveTranscript("");
      setDraftText("");
      window.localStorage.setItem(SESSION_STORAGE_KEY, data.session.id);
      if (querySessionId) {
        router.replace("/interview");
      }
    }

    async function bootstrapSession() {
      try {
        const storedSessionId = window.localStorage.getItem(SESSION_STORAGE_KEY);
        const preferredSessionId = querySessionId || storedSessionId;
        let data = null;

        if (preferredSessionId) {
          try {
            data = await fetchInterviewSession(preferredSessionId);
          } catch {
            if (preferredSessionId === storedSessionId) {
              window.localStorage.removeItem(SESSION_STORAGE_KEY);
            }
          }
        }

        if (!isMounted) {
          return;
        }

        if (data?.session) {
          setSessionId(data.session.id);
          setMessages(data.session.turns);
          setCapabilities(data.capabilities || EMPTY_CAPABILITIES);
          setDraftText("");
          setLiveTranscript("");
          window.localStorage.setItem(SESSION_STORAGE_KEY, data.session.id);

          return;
        }

        await createFreshSession();
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setErrorMessage(error.message);
        setMessages([
          {
            role: "ai",
            content: "访谈服务暂时不可用，请稍后重试。",
          },
        ]);
      } finally {
        if (isMounted) {
          setIsSessionLoading(false);
        }
      }
    }

    bootstrapSession();

    return () => {
      isMounted = false;
    };
  }, [querySessionId, router]);

  const startOrResetSession = async () => {
    if (isSubmitting || isRecording) {
      return;
    }

    setIsSessionLoading(true);
    setErrorMessage("");

    try {
      const data = await startInterviewSession();
      setSessionId(data.session.id);
      setMessages(data.session.turns);
      setCapabilities(data.capabilities || EMPTY_CAPABILITIES);
      setLiveTranscript("");
      setDraftText("");
      window.localStorage.setItem(SESSION_STORAGE_KEY, data.session.id);
      router.replace("/interview");
    } catch (error) {
      setErrorMessage(error.message || "创建新访谈失败，请稍后重试。");
    } finally {
      setIsSessionLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (replyAudioUrlRef.current) {
        URL.revokeObjectURL(replyAudioUrlRef.current);
      }

      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }

      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // no-op
        }
      }
    };
  }, []);

  const resetMediaStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    setActiveStream(null);
  };

  const stopBrowserRecognition = async () => {
    const recognition = recognitionRef.current;

    if (!recognition) {
      return transcriptRef.current.trim();
    }

    try {
      recognition.stop();
    } catch {
      recognitionRef.current = null;
      return transcriptRef.current.trim();
    }

    const transcript = await Promise.race([
      recognitionStopPromiseRef.current,
      new Promise((resolve) => {
        window.setTimeout(() => {
          resolve(transcriptRef.current.trim());
        }, 1200);
      }),
    ]);

    return typeof transcript === "string" ? transcript.trim() : "";
  };

  const startBrowserRecognition = () => {
    const SpeechRecognitionCtor = getSpeechRecognitionCtor();

    transcriptRef.current = "";
    setLiveTranscript("");

    if (!SpeechRecognitionCtor) {
      recognitionRef.current = null;
      recognitionStopPromiseRef.current = Promise.resolve("");
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "zh-CN";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognitionStopPromiseRef.current = new Promise((resolve) => {
      recognitionStopResolveRef.current = resolve;
    });

    recognition.onresult = (event) => {
      let finalTranscript = transcriptRef.current;
      let interimTranscript = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const chunk = event.results[index][0]?.transcript?.trim() || "";

        if (!chunk) {
          continue;
        }

        if (event.results[index].isFinal) {
          finalTranscript = `${finalTranscript} ${chunk}`.trim();
        } else {
          interimTranscript = `${interimTranscript} ${chunk}`.trim();
        }
      }

      transcriptRef.current = finalTranscript;
      setLiveTranscript(
        [finalTranscript, interimTranscript].filter(Boolean).join(" ").trim(),
      );
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed") {
        setErrorMessage("浏览器未允许语音识别，请检查麦克风权限。");
      }
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      recognitionStopResolveRef.current?.(transcriptRef.current.trim());
      recognitionStopResolveRef.current = null;
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch {
      recognitionRef.current = null;
      recognitionStopResolveRef.current?.("");
      recognitionStopResolveRef.current = null;
    }
  };

  const startRecorder = async () => {
    if (typeof MediaRecorder === "undefined") {
      return false;
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: false,
    });

    mediaStreamRef.current = stream;
    setActiveStream(stream);
    recordedChunksRef.current = [];

    const recordingOptions = pickRecordingOptions();
    const recorder = recordingOptions?.mimeType
      ? new MediaRecorder(stream, { mimeType: recordingOptions.mimeType })
      : new MediaRecorder(stream);

    mediaStopPromiseRef.current = new Promise((resolve) => {
      mediaStopResolveRef.current = resolve;
    });

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const mimeType =
        recordingOptions?.mimeType ||
        recordedChunksRef.current[0]?.type ||
        "audio/webm";
      const extension = recordingOptions?.extension || "webm";
      const audioBlob = new Blob(recordedChunksRef.current, { type: mimeType });

      mediaStopResolveRef.current?.({
        audioBlob,
        fileName: `memory-${Date.now()}.${extension}`,
      });
      mediaStopResolveRef.current = null;
      mediaRecorderRef.current = null;
      resetMediaStream();
    };

    recorder.start();
    mediaRecorderRef.current = recorder;
    return true;
  };

  const stopRecorder = async () => {
    const recorder = mediaRecorderRef.current;

    if (!recorder) {
      resetMediaStream();
      return null;
    }

    if (recorder.state !== "inactive") {
      recorder.stop();
    }

    return mediaStopPromiseRef.current;
  };

  const speakReply = async (payload) => {
    if (replyAudioUrlRef.current) {
      URL.revokeObjectURL(replyAudioUrlRef.current);
      replyAudioUrlRef.current = "";
    }

    if (payload.replyAudio?.base64) {
      const bytes = decodeAudioBase64(payload.replyAudio.base64);
      const blob = new Blob([bytes], {
        type: payload.replyAudio.mimeType || "audio/mpeg",
      });
      const objectUrl = URL.createObjectURL(blob);
      const audio = new Audio(objectUrl);

      replyAudioUrlRef.current = objectUrl;
      await audio.play().catch(() => {});
      return;
    }

    if (window.speechSynthesis && payload.reply?.content) {
      const utterance = new SpeechSynthesisUtterance(payload.reply.content);
      utterance.lang = "zh-CN";
      utterance.rate = 0.96;

      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    }
  };

  const syncConversation = async (data, spokenText = "") => {
    if (data.capabilities) {
      setCapabilities(data.capabilities);
    }

    setMessages(data.session.turns);
    setLiveTranscript(data.transcript || spokenText);
    setAgentState("speaking");
    await speakReply(data);

    window.setTimeout(() => {
      setAgentState("idle");
    }, 2400);
  };

  const startCapture = async () => {
    setErrorMessage("");
    transcriptRef.current = "";
    setLiveTranscript("");

    try {
      let recorderStarted = false;

      try {
        recorderStarted = await startRecorder();
      } catch (error) {
        if (!browserRecognitionSupported) {
          throw error;
        }
      }

      if (!recorderStarted && !browserRecognitionSupported) {
        setErrorMessage("当前浏览器既不支持录音，也不支持语音识别。");
        return;
      }

      startBrowserRecognition();
      setIsRecording(true);
      setAgentState("listening");
    } catch (error) {
      setErrorMessage(error.message || "无法打开麦克风，请检查浏览器权限。");
      resetMediaStream();
    }
  };

  const stopCaptureAndSubmit = async () => {
    setIsRecording(false);
    setAgentState("idle");
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const [recordingPayload, browserTranscript] = await Promise.all([
        stopRecorder(),
        stopBrowserRecognition(),
      ]);

      const transcript = browserTranscript.trim();
      let data = null;

      if (recordingPayload?.audioBlob) {
        data = await submitInterviewVoiceTurn(sessionId, {
          audioBlob: recordingPayload.audioBlob,
          fileName: recordingPayload.fileName,
          clientTranscript: transcript,
        });
      } else if (transcript) {
        data = await submitInterviewTurn(sessionId, transcript);
      } else {
        throw new Error("没有录到可用语音，请再试一次。");
      }

      await syncConversation(data, transcript);
    } catch (error) {
      setErrorMessage(error.message || "提交语音失败，请稍后重试。");
      setAgentState("idle");
    } finally {
      setIsSubmitting(false);
      resetMediaStream();
    }
  };

  const handleToggleRecord = async () => {
    if (!sessionId || isSessionLoading || isSubmitting) {
      return;
    }

    if (isRecording) {
      await stopCaptureAndSubmit();
    } else {
      await startCapture();
    }
  };

  const handleSubmitDraft = async (event) => {
    event.preventDefault();

    if (!sessionId || isSessionLoading || isSubmitting || isRecording) {
      return;
    }

    const content = draftText.trim();

    if (!content) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const data = await submitInterviewTurn(sessionId, content);
      setDraftText("");
      await syncConversation(data, content);
    } catch (error) {
      setErrorMessage(error.message || "提交文字失败，请稍后重试。");
      setAgentState("idle");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isVoiceReady =
    Boolean(sessionId) &&
    (browserRecognitionSupported || capabilities.serverTranscriptionEnabled);
  const recordings = messages.filter((message) => message.audio?.url);

  const statusText = errorMessage
    ? errorMessage
    : isSessionLoading
      ? "正在建立访谈会话..."
      : !isVoiceReady
        ? "当前无法录音提交，但仍可通过下方文字输入继续访谈。"
      : isSubmitting
        ? "正在上传录音并生成追问..."
        : isRecording
          ? liveTranscript
            ? `正在聆听：${liveTranscript}`
            : "正在录音，再按一次会结束并提交到后端。"
          : capabilities.serverSpeechEnabled
            ? "已接入录音上传、会话接口和服务端语音播报。"
            : "已接入录音上传和会话接口，回复播报会优先使用浏览器语音。下方也可直接输入文字。";

  return (
    <>
    <Navbar />
    <div className={styles.container}>
      <header className={styles.header}>
        <Link href="/" className={styles.backButton}>
          <ArrowLeft size={20} />
          <span>返回主页</span>
        </Link>
        <div className={styles.headerActions}>
          <Link href="/interview/history" className={styles.secondaryAction}>
            历史访谈
          </Link>
          <button
            type="button"
            className={styles.secondaryAction}
            onClick={startOrResetSession}
            disabled={isSessionLoading || isSubmitting || isRecording}
          >
            新建访谈
          </button>
        </div>
      </header>

      <main className={styles.mainArea}>
        <div className={styles.visualizerWrapper}>
          <VoiceVisualizer state={agentState} mediaStream={activeStream} />
        </div>
        
        <div className={styles.transcriptWrapper}>
          <TranscriptBox messages={messages} />
        </div>
      </main>

      <div className={styles.controls}>
        <button
          className={`${styles.micButton} ${isRecording ? styles.active : ""}`}
          onClick={handleToggleRecord}
          disabled={isSessionLoading || isSubmitting || !isVoiceReady}
        >
          {isRecording ? <Square className={styles.icon} /> : <Mic className={styles.icon} />}
        </button>
      </div>

      <form className={styles.textComposer} onSubmit={handleSubmitDraft}>
        <label className={styles.composerLabel} htmlFor="manual-memory-input">
          文字补录
        </label>
        <textarea
          id="manual-memory-input"
          className={styles.composerInput}
          value={draftText}
          onChange={(event) => setDraftText(event.target.value)}
          placeholder="如果不方便录音，可以直接输入一段回忆。"
          rows={4}
          disabled={isSessionLoading || isSubmitting || isRecording}
        />
        <div className={styles.composerActions}>
          <span className={styles.composerHint}>
            当前会话 ID：{sessionId || "初始化中"}
          </span>
          <button
            type="submit"
            className={styles.submitButton}
            disabled={
              isSessionLoading ||
              isSubmitting ||
              isRecording ||
              !draftText.trim()
            }
          >
            提交文字
          </button>
        </div>
      </form>

      <section className={styles.recordingsSection}>
        <div className={styles.recordingsHeader}>
          <h2 className={styles.recordingsTitle}>录音回放</h2>
          <p className={styles.recordingsMeta}>
            当前会话内已保存 {recordings.length} 段音频
          </p>
        </div>
        {recordings.length === 0 ? (
          <p className={styles.emptyRecordings}>
            暂无可回放音频。完成一次录音提交后，这里会列出原始录音；若配置了服务端 TTS，也会出现 AI 语音回复。
          </p>
        ) : (
          <div className={styles.recordingsList}>
            {recordings.map((message) => (
              <article key={message.id} className={styles.recordingCard}>
                <div className={styles.recordingTextBlock}>
                  <p className={styles.recordingRole}>
                    {message.role === "user" ? "我的录音" : "AI 语音"}
                  </p>
                  <p className={styles.recordingExcerpt}>{message.content}</p>
                </div>
                <audio
                  className={styles.audioPlayer}
                  controls
                  preload="none"
                  src={message.audio.url}
                />
              </article>
            ))}
          </div>
        )}
      </section>

      <p className={`${styles.statusText} ${errorMessage ? styles.errorText : ""}`}>
        {statusText}
      </p>
    </div>
    </>
  );
}

export default function Interview() {
  return (
    <Suspense fallback={<InterviewScreenFallback />}>
      <InterviewClient />
    </Suspense>
  );
}
