import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  jsonb,
  real,
  vector,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  interviewTrack: text("interview_track").default("both"), // 'cn' | 'en' | 'both'
  uiLanguage: text("ui_language").default("zh"), // 'zh' | 'en'
  createdAt: timestamp("created_at").defaultNow(),
});

export const roleTrack = pgTable("role_tracks", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
});

export const questions = pgTable("questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  category: text("category").notNull(), // 'technical' | 'behavioral' | 'coding'
  roleTrackId: uuid("role_track_id").references(() => roleTrack.id),
  topic: text("topic").notNull(),
  difficulty: text("difficulty"), // 'easy' | 'medium' | 'hard'
  promptZh: text("prompt_zh"),
  promptEn: text("prompt_en"),
  guidanceZh: text("guidance_zh"),
  guidanceEn: text("guidance_en"),
  rubric: jsonb("rubric"), // { points: [...], max_score: 10 }
  tags: text("tags").array(),
  targetMarket: text("target_market").default("both"), // 'cn' | 'en' | 'both'
  createdAt: timestamp("created_at").defaultNow(),
});

export const attempts = pgTable("attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  questionId: uuid("question_id").references(() => questions.id),
  interviewTrack: text("interview_track"), // 'cn' | 'en' | 'both' — track at attempt time
  languageUsed: text("language_used"), // 'zh' | 'en'
  rawAnswer: text("raw_answer"),
  totalScore: real("total_score"),
  rubricScores: jsonb("rubric_scores"),
  strengths: text("strengths").array(),
  weaknesses: text("weaknesses").array(),
  suggestedNextStep: text("suggested_next_step"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const mockSessions = pgTable("mock_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  category: text("category"),
  roleTrackId: uuid("role_track_id"),
  // cn: 'technical_coding' | 'resume_deepdive' | 'hr_behavioral'
  // en: 'technical_resume' | 'coding' | 'behavioral'
  sessionType: text("session_type"),
  languageMode: text("language_mode"), // 'zh' | 'en'
  status: text("status").default("active"), // 'active' | 'completed'
  finalScore: real("final_score"),
  finalFeedback: text("final_feedback"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const mockMessages = pgTable("mock_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").references(() => mockSessions.id),
  role: text("role"), // 'interviewer' | 'user'
  content: text("content"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const reviewQueue = pgTable("review_queue", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  questionId: uuid("question_id").references(() => questions.id),
  dueAt: timestamp("due_at"),
  priority: integer("priority").default(1),
  reason: text("reason"), // 'low_score' | 'incomplete' | 'weak_topic'
  status: text("status").default("pending"), // 'pending' | 'done'
});

export const topicMastery = pgTable("topic_mastery", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  topic: text("topic").notNull(),
  category: text("category"),
  language: text("language"),
  roleTrackId: uuid("role_track_id"),
  masteryScore: real("mastery_score").default(0),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const knowledgeSources = pgTable("knowledge_sources", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceType: text("source_type"), // 'baagu' | 'notes' | 'jd' | 'resume'
  title: text("title"),
  language: text("language"),
  roleTrackId: uuid("role_track_id"),
  fileUrl: text("file_url"),
  status: text("status").default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const knowledgeChunks = pgTable("knowledge_chunks", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceId: uuid("source_id").references(() => knowledgeSources.id),
  chunkText: text("chunk_text"),
  language: text("language"),
  topic: text("topic"),
  categoryHint: text("category_hint"),
  metadata: jsonb("metadata"),
  embedding: vector("embedding", { dimensions: 1536 }),
  createdAt: timestamp("created_at").defaultNow(),
});
