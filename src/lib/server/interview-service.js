import { randomUUID } from "crypto";
import { readStore, updateStore } from "./store";

const OPENING_MESSAGE =
  "您好，我是您的专属回忆访谈员。今天想和您聊聊什么阶段的往事呢？";

const EMPATHY_OPENERS = [
  "这段回忆一下就有画面了。",
  "听得出来，这件事在您心里很有分量。",
  "这个细节很珍贵，我先替您记下来。",
  "您一说到这里，那个年代的气息就出来了。",
];

const GENERIC_FOLLOW_UPS = [
  "如果把镜头再拉近一点，您最先想到的是哪个人或哪个场景？",
  "那时候周围的声音、气味或者天气，您现在还记得什么？",
  "如果要把这一幕讲给晚辈听，您最想让他们记住哪一点？",
  "这件事之后，您的生活有没有发生什么变化？",
];

const TOPIC_RULES = [
  {
    keywords: ["下乡", "插队", "知青", "生产队"],
    prompts: [
      "当时每天最辛苦的一项活儿是什么？",
      "那段日子里，最让您撑下去的是谁，或者什么念头？",
      "您还记得当年住的地方和一起干活的人吗？",
    ],
    title: "知青岁月里的一个片段",
    tags: ["知青", "劳动", "青春"],
  },
  {
    keywords: ["学校", "上学", "老师", "同学", "读书"],
    prompts: [
      "那位老师或者同学，为什么让您记了这么久？",
      "当时学校里最鲜明的一个画面是什么？",
      "这段求学经历后来怎样影响了您？",
    ],
    title: "求学时光",
    tags: ["求学", "成长"],
  },
  {
    keywords: ["工厂", "单位", "上班", "车间", "工作", "厂里"],
    prompts: [
      "那时候您每天最熟悉的一道工序或者一项工作是什么？",
      "单位里有没有哪位同事，让您到现在还会想起？",
      "工作最忙的时候，您是怎么把日子撑过去的？",
    ],
    title: "工作岗位上的那些年",
    tags: ["工作", "奋斗"],
  },
  {
    keywords: ["结婚", "爱人", "老伴", "对象", "婚礼"],
    prompts: [
      "您第一次认定对方很重要，是在哪个瞬间？",
      "那场婚礼或者婚后的日子，最想保留的一个细节是什么？",
      "如果现在回头看，您觉得两个人最不容易的阶段是哪几年？",
    ],
    title: "相伴的岁月",
    tags: ["婚姻", "陪伴", "家庭"],
  },
  {
    keywords: ["孩子", "儿子", "女儿", "孙子", "孙女", "出生"],
    prompts: [
      "第一次抱起孩子的时候，您脑子里闪过的第一个念头是什么？",
      "养育孩子最不容易的阶段，您现在还记得什么？",
      "这段亲情里，有没有一件小事让您格外暖心？",
    ],
    title: "家里添人的时候",
    tags: ["家庭", "亲情", "传承"],
  },
  {
    keywords: ["当兵", "部队", "战友", "连队"],
    prompts: [
      "那段军旅生活里，最让您难忘的一次任务是什么？",
      "有没有哪位战友，到现在一想起来就特别亲切？",
      "部队生活给您留下的最大改变是什么？",
    ],
    title: "军旅记忆",
    tags: ["军旅", "战友"],
  },
];

const KEYWORD_TAGS = [
  { keywords: ["下乡", "插队", "知青"], tag: "知青" },
  { keywords: ["工作", "单位", "工厂", "车间"], tag: "工作" },
  { keywords: ["学校", "老师", "同学", "读书"], tag: "求学" },
  { keywords: ["结婚", "老伴", "爱人", "对象"], tag: "婚姻" },
  { keywords: ["孩子", "儿子", "女儿", "孙子", "孙女"], tag: "亲情" },
  { keywords: ["老家", "胡同", "院子", "搬家"], tag: "故土" },
];

function sanitizeContent(content) {
  if (typeof content !== "string") {
    return "";
  }

  return content.replace(/\s+/g, " ").trim();
}

function buildMessage(role, content, extraFields = {}) {
  return {
    id: randomUUID(),
    role,
    content,
    createdAt: new Date().toISOString(),
    ...extraFields,
  };
}

function pickFrom(list, seed) {
  return list[seed % list.length];
}

function findTopicRule(text) {
  return TOPIC_RULES.find((rule) =>
    rule.keywords.some((keyword) => text.includes(keyword)),
  );
}

function inferTags(text) {
  const tags = new Set();

  KEYWORD_TAGS.forEach(({ keywords, tag }) => {
    if (keywords.some((keyword) => text.includes(keyword))) {
      tags.add(tag);
    }
  });

  return [...tags];
}

function extractYear(text) {
  const match = text.match(/(?:19|20)\d{2}/);
  return match ? Number.parseInt(match[0], 10) : null;
}

function extractDateLabel(text, year) {
  const seasonMatch = text.match(/春天|夏天|秋天|冬天|春|夏|秋|冬/);
  const season = seasonMatch ? seasonMatch[0] : "某段时光";

  if (year) {
    return `${year} ${season}`;
  }

  return "待补充年份";
}

function summarizeStory(text) {
  if (text.length <= 88) {
    return text;
  }

  return `${text.slice(0, 88)}...`;
}

function inferTitle(text, index) {
  const topicRule = findTopicRule(text);

  if (topicRule) {
    return topicRule.title;
  }

  const clauses = text.split(/[，。,！；？]/).filter(Boolean);
  const firstClause = clauses[0] ?? `人生片段 ${index + 1}`;

  return firstClause.length > 14
    ? `${firstClause.slice(0, 14)}...`
    : firstClause;
}

function buildReply(text, session) {
  const turnCount = session.turns.filter((message) => message.role === "user").length;
  const topicRule = findTopicRule(text);
  const opener = pickFrom(EMPATHY_OPENERS, turnCount);
  const promptPool = topicRule ? topicRule.prompts : GENERIC_FOLLOW_UPS;
  const followUp = pickFrom(promptPool, turnCount);

  return `${opener}我想再替您把这段往事记得更清楚一些。${followUp}`;
}

function buildMemoryCard(text, session, sessionId) {
  if (text.length < 12) {
    return null;
  }

  const index = session.extractedMemories.length;
  const year = extractYear(text);
  const tags = inferTags(text);

  return {
    id: randomUUID(),
    title: inferTitle(text, index),
    date: extractDateLabel(text, year),
    year: year ?? 9999,
    imageUrl: `/photos/photo_${(index % 5) + 1}.png`,
    story: summarizeStory(text),
    featured: false,
    featuredOrder: null,
    tags,
    source: "interview",
    sessionId,
    createdAt: new Date().toISOString(),
  };
}

export async function createInterviewSession() {
  const openingMessage = buildMessage("ai", OPENING_MESSAGE);
  const session = {
    id: randomUUID(),
    createdAt: openingMessage.createdAt,
    updatedAt: openingMessage.createdAt,
    status: "active",
    turns: [openingMessage],
    extractedMemories: [],
  };

  await updateStore((state) => ({
    ...state,
    interviewSessions: [session, ...state.interviewSessions],
  }));

  return session;
}

export async function listInterviewSessions() {
  const state = await readStore();

  return [...state.interviewSessions]
    .sort(
      (left, right) =>
        new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
    )
    .map((session) => ({
      id: session.id,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      status: session.status,
      turnCount: session.turns.length,
      extractedMemoriesCount: session.extractedMemories.length,
      audioCount: session.turns.filter((turn) => Boolean(turn.audio?.url)).length,
      userTurnCount: session.turns.filter((turn) => turn.role === "user").length,
      latestExcerpt: session.turns.at(-1)?.content ?? "",
      openingLine: session.turns[0]?.content ?? "",
    }));
}

export async function getInterviewSession(sessionId) {
  const state = await readStore();
  return state.interviewSessions.find((session) => session.id === sessionId) ?? null;
}

export async function appendInterviewTurn(sessionId, content, options = {}) {
  const sanitizedContent = sanitizeContent(content);

  if (!sanitizedContent) {
    const error = new Error("EMPTY_CONTENT");
    error.code = "EMPTY_CONTENT";
    throw error;
  }

  let payload = null;

  await updateStore((state) => {
    const sessionIndex = state.interviewSessions.findIndex(
      (session) => session.id === sessionId,
    );

    if (sessionIndex === -1) {
      const error = new Error("SESSION_NOT_FOUND");
      error.code = "SESSION_NOT_FOUND";
      throw error;
    }

    const currentSession = state.interviewSessions[sessionIndex];
    const userMessage = buildMessage(
      "user",
      sanitizedContent,
      options.userMessage ?? {},
    );
    const aiReply = buildMessage(
      "ai",
      buildReply(sanitizedContent, currentSession),
      options.aiMessage ?? {},
    );
    const memory = buildMemoryCard(sanitizedContent, currentSession, sessionId);

    const updatedSession = {
      ...currentSession,
      status: "active",
      updatedAt: aiReply.createdAt,
      turns: [...currentSession.turns, userMessage, aiReply],
      extractedMemories: memory
        ? [...currentSession.extractedMemories, memory]
        : currentSession.extractedMemories,
    };

    const interviewSessions = [...state.interviewSessions];
    interviewSessions[sessionIndex] = updatedSession;

    const galleryMemories = memory
      ? [...state.galleryMemories, memory]
      : state.galleryMemories;

    payload = {
      session: updatedSession,
      reply: aiReply,
      memory,
    };

    return {
      ...state,
      interviewSessions,
      galleryMemories,
    };
  });

  return payload;
}

export async function updateInterviewSessionStatus(sessionId, status) {
  const allowedStatuses = new Set(["active", "archived"]);

  if (!allowedStatuses.has(status)) {
    const error = new Error("INVALID_STATUS");
    error.code = "INVALID_STATUS";
    throw error;
  }

  let payload = null;

  await updateStore((state) => {
    const sessionIndex = state.interviewSessions.findIndex(
      (session) => session.id === sessionId,
    );

    if (sessionIndex === -1) {
      const error = new Error("SESSION_NOT_FOUND");
      error.code = "SESSION_NOT_FOUND";
      throw error;
    }

    const currentSession = state.interviewSessions[sessionIndex];
    const updatedSession = {
      ...currentSession,
      status,
      updatedAt: new Date().toISOString(),
    };

    const interviewSessions = [...state.interviewSessions];
    interviewSessions[sessionIndex] = updatedSession;
    payload = { session: updatedSession };

    return {
      ...state,
      interviewSessions,
    };
  });

  return payload;
}

export async function deleteInterviewSession(sessionId) {
  let payload = null;

  await updateStore((state) => {
    const session = state.interviewSessions.find(
      (currentSession) => currentSession.id === sessionId,
    );

    if (!session) {
      const error = new Error("SESSION_NOT_FOUND");
      error.code = "SESSION_NOT_FOUND";
      throw error;
    }

    payload = { session };

    return {
      ...state,
      interviewSessions: state.interviewSessions.filter(
        (currentSession) => currentSession.id !== sessionId,
      ),
      galleryMemories: state.galleryMemories.filter(
        (memory) =>
          !(memory.source === "interview" && memory.sessionId === sessionId),
      ),
    };
  });

  return payload;
}

export async function patchInterviewTurn(sessionId, turnId, patch) {
  let payload = null;

  await updateStore((state) => {
    const sessionIndex = state.interviewSessions.findIndex(
      (session) => session.id === sessionId,
    );

    if (sessionIndex === -1) {
      const error = new Error("SESSION_NOT_FOUND");
      error.code = "SESSION_NOT_FOUND";
      throw error;
    }

    const currentSession = state.interviewSessions[sessionIndex];
    const turnIndex = currentSession.turns.findIndex((turn) => turn.id === turnId);

    if (turnIndex === -1) {
      const error = new Error("TURN_NOT_FOUND");
      error.code = "TURN_NOT_FOUND";
      throw error;
    }

    const turns = [...currentSession.turns];
    turns[turnIndex] = {
      ...turns[turnIndex],
      ...patch,
    };

    const updatedSession = {
      ...currentSession,
      updatedAt: new Date().toISOString(),
      turns,
    };

    const interviewSessions = [...state.interviewSessions];
    interviewSessions[sessionIndex] = updatedSession;

    payload = {
      session: updatedSession,
      turn: turns[turnIndex],
    };

    return {
      ...state,
      interviewSessions,
    };
  });

  return payload;
}
