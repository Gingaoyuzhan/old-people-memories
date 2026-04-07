import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import {
  appendInterviewTurn,
  getInterviewSession,
  patchInterviewTurn,
} from "./interview-service";

const MEDIA_ROOT = path.join(process.cwd(), "data", "voice-media");
const INPUT_ROOT = path.join(MEDIA_ROOT, "inputs");
const OUTPUT_ROOT = path.join(MEDIA_ROOT, "outputs");
const VALID_SCOPES = new Set(["inputs", "outputs"]);

function getOpenAIConfig() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const baseUrl = (
    process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1"
  ).replace(/\/$/, "");

  return {
    apiKey,
    baseUrl,
    transcriptionModel:
      process.env.OPENAI_TRANSCRIPTION_MODEL?.trim() || "gpt-4o-mini-transcribe",
    transcriptionLanguage:
      process.env.OPENAI_TRANSCRIPTION_LANGUAGE?.trim() || "zh",
    speechModel:
      process.env.OPENAI_TTS_MODEL?.trim() || "gpt-4o-mini-tts",
    speechVoice: process.env.OPENAI_TTS_VOICE?.trim() || "alloy",
    speechFormat: process.env.OPENAI_TTS_FORMAT?.trim() || "mp3",
  };
}

export function getVoiceCapabilities() {
  const config = getOpenAIConfig();
  const hasProvider = Boolean(config.apiKey);

  return {
    storageEnabled: true,
    serverTranscriptionEnabled: hasProvider,
    serverSpeechEnabled: hasProvider,
    provider: hasProvider ? "openai" : "browser",
  };
}

function sanitizeTranscript(text) {
  if (typeof text !== "string") {
    return "";
  }

  return text.replace(/\s+/g, " ").trim();
}

function pickExtension(mimeType = "") {
  if (mimeType.includes("mpeg") || mimeType.includes("mp3")) {
    return "mp3";
  }

  if (mimeType.includes("mp4")) {
    return "mp4";
  }

  if (mimeType.includes("ogg")) {
    return "ogg";
  }

  if (mimeType.includes("wav")) {
    return "wav";
  }

  return "webm";
}

function buildMimeType(format = "") {
  if (format === "mp3") {
    return "audio/mpeg";
  }

  if (format === "wav") {
    return "audio/wav";
  }

  if (format === "ogg") {
    return "audio/ogg";
  }

  if (format === "aac") {
    return "audio/aac";
  }

  return `audio/${format || "mpeg"}`;
}

function sanitizeFileToken(token = "") {
  return path.basename(token);
}

function buildAudioAsset(scope, sessionId, storedFile) {
  return {
    kind: "audio",
    scope,
    fileId: storedFile.fileId,
    fileName: storedFile.fileName,
    mimeType: storedFile.mimeType,
    size: storedFile.size,
    url: `/api/media/${scope}/${sessionId}/${encodeURIComponent(storedFile.fileName)}`,
  };
}

async function ensureMediaDir(root, sessionId) {
  const dir = path.join(root, sessionId);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

async function persistInputAudio(sessionId, audioFile) {
  if (!audioFile) {
    return null;
  }

  const mimeType = audioFile.type || "audio/webm";
  const extension = pickExtension(mimeType);
  const fileId = randomUUID();
  const dir = await ensureMediaDir(INPUT_ROOT, sessionId);
  const fileName = `${fileId}.${extension}`;
  const filePath = path.join(dir, fileName);
  const buffer = Buffer.from(await audioFile.arrayBuffer());

  await fs.writeFile(filePath, buffer);

  return {
    fileId,
    fileName,
    filePath,
    mimeType,
    size: buffer.byteLength,
  };
}

async function persistOutputAudio(sessionId, audioBuffer, mimeType) {
  const extension = pickExtension(mimeType);
  const fileId = randomUUID();
  const dir = await ensureMediaDir(OUTPUT_ROOT, sessionId);
  const fileName = `${fileId}.${extension}`;
  const filePath = path.join(dir, fileName);

  await fs.writeFile(filePath, audioBuffer);

  return {
    fileId,
    fileName,
    filePath,
    mimeType,
    size: audioBuffer.byteLength,
  };
}

async function transcribeWithOpenAI(audioFile) {
  const config = getOpenAIConfig();
  const form = new FormData();
  const mimeType = audioFile.type || "audio/webm";
  const extension = pickExtension(mimeType);
  const fileName = audioFile.name || `memory-input.${extension}`;
  const blob = new Blob([await audioFile.arrayBuffer()], { type: mimeType });

  form.append("file", blob, fileName);
  form.append("model", config.transcriptionModel);
  form.append("language", config.transcriptionLanguage);

  const response = await fetch(`${config.baseUrl}/audio/transcriptions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: form,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      payload?.error?.message || payload?.message || "服务端语音转写失败。";
    const error = new Error(message);
    error.code = "TRANSCRIPTION_REQUEST_FAILED";
    throw error;
  }

  return sanitizeTranscript(payload.text);
}

async function synthesizeWithOpenAI(sessionId, text) {
  const config = getOpenAIConfig();
  const response = await fetch(`${config.baseUrl}/audio/speech`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: config.speechModel,
      voice: config.speechVoice,
      input: text,
      format: config.speechFormat,
      response_format: config.speechFormat,
    }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const message =
      payload?.error?.message || payload?.message || "服务端语音播报生成失败。";
    const error = new Error(message);
    error.code = "SPEECH_REQUEST_FAILED";
    throw error;
  }

  const audioBuffer = Buffer.from(await response.arrayBuffer());
  const mimeType = buildMimeType(config.speechFormat);
  const storedFile = await persistOutputAudio(sessionId, audioBuffer, mimeType);

  return {
    ...storedFile,
    base64: audioBuffer.toString("base64"),
  };
}

export async function processInterviewVoiceTurn(sessionId, payload = {}) {
  const session = await getInterviewSession(sessionId);

  if (!session) {
    const error = new Error("访谈会话不存在。");
    error.code = "SESSION_NOT_FOUND";
    throw error;
  }

  const audioFile = payload.audioFile ?? null;
  const storedInputAudio = await persistInputAudio(sessionId, audioFile);
  const capabilities = getVoiceCapabilities();

  let transcript = sanitizeTranscript(payload.clientTranscript);
  let transcriptSource = transcript ? "browser" : "none";

  if (!transcript && audioFile && capabilities.serverTranscriptionEnabled) {
    transcript = await transcribeWithOpenAI(audioFile);
    transcriptSource = "server";
  }

  if (!transcript) {
    const error = new Error("当前无法从录音中得到可用文字。");
    error.code = "TRANSCRIPTION_UNAVAILABLE";
    throw error;
  }

  const inputAudio = storedInputAudio
    ? buildAudioAsset("inputs", sessionId, storedInputAudio)
    : null;
  const interviewResult = await appendInterviewTurn(sessionId, transcript, {
    userMessage: inputAudio ? { audio: inputAudio } : {},
  });

  let replyAudio = null;
  let speechSource = "browser";

  if (capabilities.serverSpeechEnabled) {
    try {
      const synthesizedAudio = await synthesizeWithOpenAI(
        sessionId,
        interviewResult.reply.content,
      );
      const storedReplyAudio = buildAudioAsset(
        "outputs",
        sessionId,
        synthesizedAudio,
      );
      const patchedReply = await patchInterviewTurn(sessionId, interviewResult.reply.id, {
        audio: storedReplyAudio,
      });

      interviewResult.session = patchedReply.session;
      interviewResult.reply = patchedReply.turn;
      replyAudio = {
        ...storedReplyAudio,
        base64: synthesizedAudio.base64,
      };
      speechSource = "server";
    } catch {
      replyAudio = null;
      speechSource = "browser";
    }
  }

  return {
    ...interviewResult,
    capabilities,
    transcript,
    transcriptSource,
    inputAudio,
    replyAudio,
    speechSource,
  };
}

export function resolveAudioFilePath(scope, sessionId, fileName) {
  if (!VALID_SCOPES.has(scope)) {
    const error = new Error("INVALID_SCOPE");
    error.code = "INVALID_SCOPE";
    throw error;
  }

  const safeSessionId = sanitizeFileToken(sessionId);
  const safeFileName = sanitizeFileToken(fileName);
  const root = scope === "inputs" ? INPUT_ROOT : OUTPUT_ROOT;

  return path.join(root, safeSessionId, safeFileName);
}

export async function deleteInterviewMedia(sessionId) {
  const safeSessionId = sanitizeFileToken(sessionId);

  await Promise.all([
    fs.rm(path.join(INPUT_ROOT, safeSessionId), {
      recursive: true,
      force: true,
    }),
    fs.rm(path.join(OUTPUT_ROOT, safeSessionId), {
      recursive: true,
      force: true,
    }),
  ]);
}
