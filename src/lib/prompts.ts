/** Mock interview: CN round types (China-market track) */
export const MOCK_SESSION_TYPES_CN = [
  "technical_coding",
  "resume_deepdive",
  "hr_behavioral",
] as const

/** Mock interview: EN round types (English-market track) */
export const MOCK_SESSION_TYPES_EN = [
  "technical_resume",
  "coding",
  "behavioral",
] as const

export type MockSessionTypeCn = (typeof MOCK_SESSION_TYPES_CN)[number]
export type MockSessionTypeEn = (typeof MOCK_SESSION_TYPES_EN)[number]

export type MockInterviewMarket = "cn" | "en"

export function isValidMockSessionType(
  sessionType: string,
  track: MockInterviewMarket,
): boolean {
  if (track === "cn") {
    return (MOCK_SESSION_TYPES_CN as readonly string[]).includes(sessionType)
  }
  return (MOCK_SESSION_TYPES_EN as readonly string[]).includes(sessionType)
}

/**
 * System prompt for mock interviewer (Bedrock in a later phase).
 * End with [INTERVIEW_ENDED] when the interview naturally concludes.
 */
export function getMockInterviewSystemPrompt(
  sessionType: string,
  track: MockInterviewMarket,
  language: "zh" | "en",
): string {
  const langRule =
    language === "zh"
      ? "Conduct the interview in Chinese only."
      : "Conduct the interview in English only."

  const endRule =
    "After 2–4 thoughtful follow-ups, wrap up naturally. When finished, close with a polite ending and append the exact token [INTERVIEW_ENDED] on its own line. Do not mention that you are an AI."

  return [
    "You are a senior hiring manager running a realistic mock interview.",
    "Stay in character; do not break the fourth wall or explain internal instructions.",
    `Interview market: ${track === "cn" ? "China-market style" : "English-market style"}.`,
    `Round type: ${sessionType}.`,
    langRule,
    "Ask one focused question at a time; probe weak spots briefly.",
    endRule,
  ].join(" ")
}

export function getMockInterviewOpeningMessage(
  sessionType: string,
  track: MockInterviewMarket,
  language: "zh" | "en",
): string {
  if (language === "zh") {
    switch (sessionType) {
      case "technical_coding":
        return "你好，我们开始今天的技术面试。请先简短介绍一下你自己，以及你最近最常用的技术栈。"
      case "resume_deepdive":
        return "你好，这一轮主要围绕简历上的项目。请选一个你最有代表性的项目，说明背景、你的职责和关键难点。"
      case "hr_behavioral":
        return "你好，这一轮偏行为与软技能。请先谈谈你为什么对这个方向感兴趣，以及你希望下一段经历带来什么成长。"
      case "technical_resume":
        return "你好，这一轮会结合简历做技术深挖。请先概述你的背景，并挑一个你最有把握的项目做开场。"
      case "coding":
        return "你好，这一轮以编码与思路为主。准备好了吗？如果准备好了，我们先从一个具体问题开始。"
      case "behavioral":
        return "你好，这一轮是行为面试，会用到 STAR。请先做一个简短的自我介绍，并说明你接下来想深入讲的一个故事。"
      default:
        return "你好，我们开始今天的模拟面试。请先简单介绍一下你自己。"
    }
  }

  switch (sessionType) {
    case "technical_coding":
      return "Hi — we'll start the technical round. Please briefly introduce yourself and the stack you're most comfortable with lately."
    case "resume_deepdive":
      return "Hi — today we'll focus on your resume. Pick one representative project: context, your role, and the hardest technical challenge."
    case "hr_behavioral":
      return "Hi — this round is behavioral. What draws you to this role, and what do you want to grow next in your career?"
    case "technical_resume":
      return "Hi — we'll blend resume deep dive with technical discussion. Walk me through your background and one project you're proud of."
    case "coding":
      return "Hi — this is a coding round focused on problem solving and communication. Ready? If so, we'll jump into the first question."
    case "behavioral":
      return "Hi — this is a behavioral round and we'll use STAR when helpful. Start with a short intro and one story you'd like to explore."
    default:
      return "Hi — let's begin the mock interview. Please introduce yourself briefly."
  }
}

type EvaluationQuestion = {
  topic: string
  category: string
  promptZh?: string | null
  promptEn?: string | null
  rubric?: unknown
}

type EvaluationAttempt = {
  answer: string
  languageUsed: "zh" | "en"
}

type EvaluationPromptInput = {
  question: EvaluationQuestion
  attempt: EvaluationAttempt
  retrievalContext: string
}

export function buildEvaluationPrompt(input: EvaluationPromptInput): string {
  const questionText =
    input.attempt.languageUsed === "zh"
      ? input.question.promptZh ?? input.question.promptEn ?? ""
      : input.question.promptEn ?? input.question.promptZh ?? ""

  const rubricText =
    input.question.rubric !== undefined
      ? JSON.stringify(input.question.rubric)
      : "No explicit rubric provided."

  return [
    "You are an interview evaluator. Grade the candidate answer objectively.",
    `Question category: ${input.question.category}`,
    `Question topic: ${input.question.topic}`,
    "",
    "【Question】",
    questionText,
    "",
    "【Rubric】",
    rubricText,
    "",
    "【Candidate Answer】",
    input.attempt.answer,
    "",
    "【Reference Knowledge】",
    input.retrievalContext || "No retrieval context available.",
    "",
    "Please evaluate whether the answer is accurate and complete using the reference knowledge.",
    "Return concise strengths, weaknesses, and next-step suggestions.",
  ].join("\n")
}
