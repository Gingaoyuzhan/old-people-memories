async function parseResponse(response) {
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error ?? "请求失败，请稍后重试。");
  }

  return payload;
}

export async function fetchGalleryMemories() {
  const response = await fetch("/api/gallery", {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse(response);
}

export async function createGalleryMemory({
  imageFile,
  title,
  date,
  year,
  story,
  tags,
  featured,
}) {
  const formData = new FormData();

  if (imageFile) {
    formData.append("image", imageFile, imageFile.name || "gallery-upload");
  }

  if (title) {
    formData.append("title", title);
  }

  if (date) {
    formData.append("date", date);
  }

  if (year) {
    formData.append("year", year);
  }

  if (story) {
    formData.append("story", story);
  }

  if (tags) {
    formData.append("tags", tags);
  }

  if (featured) {
    formData.append("featured", "true");
  }

  const response = await fetch("/api/gallery", {
    method: "POST",
    body: formData,
  });

  return parseResponse(response);
}

export async function updateGalleryMemory(memoryId, patch) {
  const response = await fetch(`/api/gallery/${memoryId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(patch),
  });

  return parseResponse(response);
}

export async function moveGalleryMemory(memoryId, direction) {
  const response = await fetch(`/api/gallery/${memoryId}/move`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ direction }),
  });

  return parseResponse(response);
}

export async function startInterviewSession() {
  const response = await fetch("/api/interview/sessions", {
    method: "POST",
    cache: "no-store",
  });

  return parseResponse(response);
}

export async function fetchInterviewSession(sessionId) {
  const response = await fetch(`/api/interview/sessions/${sessionId}`, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse(response);
}

export async function fetchInterviewSessions() {
  const response = await fetch("/api/interview/sessions", {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse(response);
}

export async function updateInterviewSessionStatus(sessionId, status) {
  const response = await fetch(`/api/interview/sessions/${sessionId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });

  return parseResponse(response);
}

export async function removeInterviewSession(sessionId) {
  const response = await fetch(`/api/interview/sessions/${sessionId}`, {
    method: "DELETE",
  });

  return parseResponse(response);
}

export async function submitInterviewTurn(sessionId, content) {
  const response = await fetch(`/api/interview/sessions/${sessionId}/turns`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ content }),
  });

  return parseResponse(response);
}

export async function submitInterviewVoiceTurn(
  sessionId,
  { audioBlob, fileName, clientTranscript },
) {
  const formData = new FormData();

  if (audioBlob) {
    formData.append("audio", audioBlob, fileName || "memory-input.webm");
  }

  if (clientTranscript) {
    formData.append("clientTranscript", clientTranscript);
  }

  const response = await fetch(`/api/interview/sessions/${sessionId}/voice`, {
    method: "POST",
    body: formData,
  });

  return parseResponse(response);
}
