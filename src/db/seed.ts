import { config } from "dotenv";
import { resolve } from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

config({ path: resolve(process.cwd(), ".env.local") });
config({ path: resolve(process.cwd(), ".env") });

type Rubric = {
  max_score: number;
  points: Array<{ id: string; label: string; weight: number }>;
};

function buildRubric(
  maxScore: number,
  points: Rubric["points"],
): Rubric {
  return { max_score: maxScore, points };
}

/** Stable IDs so re-runs use onConflictDoNothing() */
const TRACK = {
  SDE: "a0000001-0000-4000-8000-000000000001",
  MLE: "a0000001-0000-4000-8000-000000000002",
  AI_BACKEND: "a0000001-0000-4000-8000-000000000003",
} as const;

const Q = {
  T_REDIS_ZH: "b0000001-0000-4000-8000-000000000001",
  T_SHORTURL_ZH: "b0000001-0000-4000-8000-000000000002",
  T_DEADLOCK_ZH: "b0000001-0000-4000-8000-000000000003",
  T_REST_GRAPHQL_EN: "b0000001-0000-4000-8000-000000000004",
  T_INDEX_EN: "b0000001-0000-4000-8000-000000000005",
  T_CAP_EN: "b0000001-0000-4000-8000-000000000006",
  B_STAR_FAIL_ZH: "b0000001-0000-4000-8000-000000000007",
  B_TEAM_ZH: "b0000001-0000-4000-8000-000000000008",
  B_DISAGREE_EN: "b0000001-0000-4000-8000-000000000009",
  B_LEARN_FAST_EN: "b0000001-0000-4000-8000-00000000000a",
  C_TWO_SUM_EN: "b0000001-0000-4000-8000-00000000000b",
  C_COMPLEXITY_EN: "b0000001-0000-4000-8000-00000000000c",
  E_RESUME_DEEP_EN: "b0000001-0000-4000-8000-00000000000d",
  E_REDIS_CONTEXT_EN: "b0000001-0000-4000-8000-00000000000e",
} as const;

async function seed() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and configure Neon.",
    );
  }

  const pool = new Pool({ connectionString });

  try {
    const db = drizzle(pool, { schema });

    await db
    .insert(schema.roleTrack)
    .values([
      {
        id: TRACK.SDE,
        name: "SDE",
        description:
          "Software engineering: backend, systems, and engineering practices.",
      },
      {
        id: TRACK.MLE,
        name: "MLE",
        description:
          "Machine learning engineering: training, evaluation, deployment, and data pipelines.",
      },
      {
        id: TRACK.AI_BACKEND,
        name: "AI Backend",
        description:
          "AI application backends: inference services, vector retrieval, and LLM orchestration.",
      },
    ])
    .onConflictDoNothing();

    await db
    .insert(schema.questions)
    .values([
      {
        id: Q.T_REDIS_ZH,
        category: "technical",
        roleTrackId: TRACK.SDE,
        topic: "Redis",
        difficulty: "medium",
        promptZh:
          "请说明 Redis 的两种持久化方式 RDB 与 AOF 的差异：各自优缺点、适用场景，以及可能的数据丢失风险。",
        promptEn:
          "Briefly explain Redis persistence: RDB vs AOF (trade-offs and when to use each).",
        guidanceZh:
          "可从快照频率、恢复速度、磁盘占用、fsync 策略谈起；提到 rewrite 与混合持久化加分。",
        guidanceEn:
          "Mention snapshot vs append-only log, durability vs performance, and AOF rewrite.",
        rubric: buildRubric(10, [
          { id: "accuracy", label: "概念准确（RDB/AOF 机制）", weight: 4 },
          { id: "tradeoffs", label: "权衡与场景", weight: 3 },
          { id: "risks", label: "风险与缓解（丢数据、rewrite）", weight: 3 },
        ]),
        tags: ["redis", "persistence", "cache"],
        targetMarket: "cn",
      },
      {
        id: Q.T_SHORTURL_ZH,
        category: "technical",
        roleTrackId: TRACK.SDE,
        topic: "System Design",
        difficulty: "hard",
        promptZh:
          "设计一个短链服务：说明核心 API、短码生成策略、重定向路径、计数与防碰撞思路；可简述数据库与缓存分工。",
        promptEn:
          "Outline a URL shortener: APIs, ID generation, redirect flow, and scaling hints.",
        guidanceZh:
          "STAR 不必；技术向：Base62、自增 ID vs 随机、Bloom filter、302、读写分离可点到为止。",
        guidanceEn:
          "Cover encoding, collision handling, hot links, and analytics if time permits.",
        rubric: buildRubric(10, [
          { id: "api", label: "API 与数据模型清晰", weight: 3 },
          { id: "id_gen", label: "短码生成与唯一性", weight: 3 },
          { id: "scale", label: "扩展与缓存思路", weight: 4 },
        ]),
        tags: ["system-design", "short-url"],
        targetMarket: "cn",
      },
      {
        id: Q.T_DEADLOCK_ZH,
        category: "technical",
        roleTrackId: TRACK.SDE,
        topic: "Concurrency",
        difficulty: "medium",
        promptZh:
          "解释死锁产生的四个必要条件，并给出在工程实践中常用的预防或检测手段（可结合数据库事务或锁举例）。",
        promptEn:
          "Explain deadlock conditions and practical prevention/detection (DB or locks).",
        guidanceZh:
          "四条件：互斥、占有且等待、不可抢占、循环等待；可提超时、顺序加锁、死锁检测图。",
        guidanceEn:
          "Name Coffman conditions; mention lock ordering, timeouts, wait-for graph.",
        rubric: buildRubric(10, [
          { id: "conditions", label: "四个条件表述正确", weight: 4 },
          { id: "mitigation", label: "预防/检测手段", weight: 4 },
          { id: "example", label: "结合实例", weight: 2 },
        ]),
        tags: ["concurrency", "deadlock"],
        targetMarket: "cn",
      },
      {
        id: Q.T_REST_GRAPHQL_EN,
        category: "technical",
        roleTrackId: TRACK.SDE,
        topic: "APIs",
        difficulty: "easy",
        promptZh:
          "用中文简述 REST 与 GraphQL 在数据获取、版本演进与缓存友好性上的主要差异。",
        promptEn:
          "Compare REST and GraphQL: fetching model, versioning, and caching characteristics.",
        guidanceZh:
          "REST：多资源多请求；GraphQL：单端点、schema、N+1 与缓存挑战。",
        guidanceEn:
          "Discuss over/under-fetching, HTTP caching vs persisted queries, resolver cost.",
        rubric: buildRubric(10, [
          { id: "fetching", label: "抓取模型对比", weight: 4 },
          { id: "ops", label: "运维/版本/生态", weight: 3 },
          { id: "caching", label: "缓存与性能考量", weight: 3 },
        ]),
        tags: ["rest", "graphql", "api"],
        targetMarket: "en",
      },
      {
        id: Q.T_INDEX_EN,
        category: "technical",
        roleTrackId: TRACK.SDE,
        topic: "Databases",
        difficulty: "medium",
        promptZh: "简述 B-Tree 索引为何适合磁盘与范围查询（中文要点即可）。",
        promptEn:
          "Explain why B-Tree indexes suit disk-backed databases and range queries.",
        guidanceZh: "节点扇出、树高、顺序扫描与最左前缀；可对比哈希索引。",
        guidanceEn:
          "Fanout, height, leaf ordering, clustering vs secondary indexes briefly.",
        rubric: buildRubric(10, [
          { id: "structure", label: "B-Tree 核心性质", weight: 4 },
          { id: "range", label: "范围查询与排序", weight: 3 },
          { id: "limits", label: "局限（写放大、选择性）", weight: 3 },
        ]),
        tags: ["indexing", "b-tree", "sql"],
        targetMarket: "en",
      },
      {
        id: Q.T_CAP_EN,
        category: "technical",
        roleTrackId: TRACK.AI_BACKEND,
        topic: "Distributed Systems",
        difficulty: "medium",
        promptZh: "用一两句话说明 CAP 定理，并各举一个 CP / AP 倾向的系统场景。",
        promptEn:
          "State the CAP theorem and give one example each favoring CP vs AP in practice.",
        guidanceZh: "分区时可用性与一致性不可兼得；举例：ZK vs Dynamo 风格。",
        guidanceEn:
          "Partition tolerance mandatory; trade-off between C and A during partitions.",
        rubric: buildRubric(10, [
          { id: "statement", label: "定理表述准确", weight: 4 },
          { id: "examples", label: "例子贴切", weight: 4 },
          { id: "nuance", label: "工程中的折中", weight: 2 },
        ]),
        tags: ["cap", "distributed-systems"],
        targetMarket: "both",
      },
      {
        id: Q.B_STAR_FAIL_ZH,
        category: "behavioral",
        roleTrackId: TRACK.SDE,
        topic: "Growth",
        difficulty: "medium",
        promptZh:
          "请用 STAR 结构描述一次你搞砸了的经历：背景、你的行动、结果、以及事后如何改进。",
        promptEn:
          "Describe a failure using STAR: context, action, result, and what you changed.",
        guidanceZh:
          "Situation/Task/Action/Result 四段清晰；突出反思与可验证的改进。",
        guidanceEn:
          "Keep it authentic; emphasize ownership and measurable follow-up.",
        rubric: buildRubric(10, [
          { id: "star", label: "STAR 结构完整", weight: 4 },
          { id: "ownership", label: "责任与反思", weight: 3 },
          { id: "outcome", label: "改进与结果", weight: 3 },
        ]),
        tags: ["behavioral", "star", "failure"],
        targetMarket: "both",
      },
      {
        id: Q.B_TEAM_ZH,
        category: "behavioral",
        roleTrackId: TRACK.SDE,
        topic: "Collaboration",
        difficulty: "medium",
        promptZh:
          "讲述一次你与意见不合的同事或合作方协作完成目标的经历：冲突点、你如何沟通、结果如何。",
        promptEn:
          "Tell me about working with a difficult stakeholder; how you aligned and delivered.",
        guidanceZh:
          "避免抱怨个人；强调事实、共同目标、妥协与文档化结论。",
        guidanceEn:
          "Show empathy, conflict resolution, and outcome for the team/product.",
        rubric: buildRubric(10, [
          { id: "context", label: "情境与冲突清楚", weight: 3 },
          { id: "communication", label: "沟通策略", weight: 4 },
          { id: "result", label: "结果与复盘", weight: 3 },
        ]),
        tags: ["behavioral", "collaboration"],
        targetMarket: "both",
      },
      {
        id: Q.B_DISAGREE_EN,
        category: "behavioral",
        roleTrackId: TRACK.MLE,
        topic: "Leadership",
        difficulty: "medium",
        promptEn:
          "Tell me about a time you disagreed with your manager or tech lead. What was the disagreement, how did you proceed, and what was the outcome?",
        promptZh:
          "描述一次你与上级技术意见不一致的经历：分歧点、你如何推进、最终结果。请尽量用 STAR。",
        guidanceEn:
          "Use STAR; focus on respectful dissent, data/experiments, and team learning.",
        guidanceZh:
          "尊重 + 数据/实验支撑 + 对齐业务目标；说明最终决策与学到的东西。",
        rubric: buildRubric(10, [
          { id: "clarity", label: "叙述清晰、有结构", weight: 3 },
          { id: "process", label: "处理分歧的方式", weight: 4 },
          { id: "outcome", label: "结果与学习", weight: 3 },
        ]),
        tags: ["behavioral", "star", "conflict"],
        targetMarket: "both",
      },
      {
        id: Q.B_LEARN_FAST_EN,
        category: "behavioral",
        roleTrackId: TRACK.MLE,
        topic: "Learning",
        difficulty: "easy",
        promptEn:
          "Describe a situation where you had to learn a new domain or tool quickly to deliver. What was your approach?",
        promptZh:
          "举例说明你如何在短时间内学会新领域或新工具并完成交付：你的学习路径与产出。",
        guidanceEn:
          "Mention prioritization, docs vs prototypes, mentors, and validation.",
        guidanceZh:
          "学习路径（文档/原型/请教）、里程碑与如何验证掌握程度。",
        rubric: buildRubric(10, [
          { id: "context", label: "背景与挑战明确", weight: 3 },
          { id: "approach", label: "学习方法具体", weight: 4 },
          { id: "impact", label: "交付与影响", weight: 3 },
        ]),
        tags: ["behavioral", "learning"],
        targetMarket: "both",
      },
      {
        id: Q.C_TWO_SUM_EN,
        category: "coding",
        roleTrackId: TRACK.SDE,
        topic: "Algorithms",
        difficulty: "easy",
        promptEn:
          "Explain how you would solve the Two Sum problem (return indices that sum to target). Discuss brute force vs hash map, time/space complexity, and edge cases.",
        promptZh:
          "简述 Two Sum 思路：暴力与哈希两种做法，时空复杂度与边界情况。",
        guidanceEn:
          "O(n²) vs O(n); duplicate values; why hash map works; no need for full code.",
        guidanceZh:
          "强调一次遍历 + 补数查找；注意重复元素与索引不可复用。",
        rubric: buildRubric(10, [
          { id: "approach", label: "正确思路（哈希/暴力）", weight: 4 },
          { id: "complexity", label: "复杂度分析", weight: 3 },
          { id: "edge", label: "边界与实现注意点", weight: 3 },
        ]),
        tags: ["coding", "hash-map", "two-sum"],
        targetMarket: "both",
      },
      {
        id: Q.C_COMPLEXITY_EN,
        category: "coding",
        roleTrackId: TRACK.MLE,
        topic: "Complexity",
        difficulty: "easy",
        promptEn:
          "Analyze the time complexity of nested loops where outer runs n and inner runs i for i from 1 to n. Justify your answer.",
        promptZh: "分析双层循环：外层 n 次，内层依赖 i 时的总时间复杂度并推导。",
        guidanceEn:
          "Sum i from 1 to n is Θ(n²); relate to arithmetic series.",
        guidanceZh: "内层总次数 1+2+…+n = n(n+1)/2，故 Θ(n²)。",
        rubric: buildRubric(10, [
          { id: "derivation", label: "求和/推导正确", weight: 5 },
          { id: "notation", label: "渐近记号使用正确", weight: 3 },
          { id: "intuition", label: "直观解释", weight: 2 },
        ]),
        tags: ["coding", "big-o", "loops"],
        targetMarket: "both",
      },
      {
        id: Q.E_RESUME_DEEP_EN,
        category: "behavioral",
        roleTrackId: TRACK.SDE,
        topic: "Resume Deep Dive",
        difficulty: "medium",
        promptEn:
          "Walk me through a challenging project on your resume. What was the goal, your role, the biggest technical trade-off, and the outcome?",
        promptZh:
          "请结合简历上最有挑战的一个项目：目标、你的职责、关键技术权衡与结果。",
        guidanceEn:
          "Use STAR; quantify impact; be ready for follow-ups on architecture and decisions.",
        guidanceZh:
          "STAR 结构；量化结果；准备架构与决策的追问。",
        rubric: buildRubric(10, [
          { id: "clarity", label: "Clear project narrative", weight: 3 },
          { id: "depth", label: "Technical / ownership depth", weight: 4 },
          { id: "impact", label: "Measurable outcome", weight: 3 },
        ]),
        tags: ["behavioral", "resume", "en-market"],
        targetMarket: "en",
      },
      {
        id: Q.E_REDIS_CONTEXT_EN,
        category: "technical",
        roleTrackId: TRACK.SDE,
        topic: "Redis",
        difficulty: "medium",
        promptEn:
          "You mentioned using Redis in your last role — how did you handle cache invalidation? What could go wrong?",
        promptZh:
          "你简历里提到用过 Redis——请说明当时如何做缓存失效？有哪些风险？",
        guidanceEn:
          "Discuss TTL, event-driven invalidation, versioning, thundering herd, and consistency.",
        guidanceZh:
          "可谈 TTL、事件驱动失效、版本号、击穿与一致性。",
        rubric: buildRubric(10, [
          { id: "strategy", label: "Invalidation strategy", weight: 4 },
          { id: "failure", label: "Failure modes & mitigations", weight: 3 },
          { id: "tradeoffs", label: "Trade-offs", weight: 3 },
        ]),
        tags: ["redis", "cache", "resume-context", "en-market"],
        targetMarket: "en",
      },
    ])
    .onConflictDoNothing();
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
